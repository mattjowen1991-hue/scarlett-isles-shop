/* Scarlett Isles Merchant's Ledger v1.1
   Now with game-icons.net SVG support!
*/

const $ = (id) => document.getElementById(id);

// ========== STATE ==========
const state = {
  data: null,
  icons: null,
  items: [],
  settlements: [],
  shopTypes: [],
  filtered: [],
  cart: [],
  weekSeed: getWeekSeed()
};

const CART_KEY = "si_merchant_cart_v1";
const GOLD_KEY = "si_merchant_gold_v1";

// Icon configuration
const ICON_CONFIG = {
  baseUrl: "https://game-icons.net/icons",
  foreground: "f2d38a", // Gold color matching the theme
  background: "transparent"
};

// Fallback emoji icons by category
const FALLBACK_ICONS = {
  "Weapons": "⚔️",
  "Armor": "🛡️",
  "Shields": "🛡️",
  "Potions": "🧪",
  "Poisons": "☠️",
  "Components": "✨",
  "Adventuring Gear": "🎒",
  "Tools": "🔧",
  "Supplies": "📦",
  "Scrolls": "📜",
  "Wands": "🪄",
  "Magical Items": "✨",
  "Holy Items": "☀️",
  "Contraband": "🗝️",
  "default": "📦"
};

// ========== UTILITIES ==========

function getWeekSeed() {
  const now = new Date();
  const year = now.getFullYear();
  const startOfYear = new Date(year, 0, 1);
  const days = Math.floor((now - startOfYear) / (24 * 60 * 60 * 1000));
  const week = Math.ceil((days + startOfYear.getDay() + 1) / 7);
  return `${year}-W${String(week).padStart(2, '0')}`;
}

function seededRandom(seed) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return ((h >>> 0) % 10000) / 10000;
}

function shuffleWithSeed(array, seed) {
  const result = [...array];
  for (let i = result.length - 1; i > 0; i--) {
    const seedStr = `${seed}-shuffle-${i}`;
    const j = Math.floor(seededRandom(seedStr) * (i + 1));
    [result[i], result[j]] = [result[j], result[i]];
  }
  return result;
}

function escapeHtml(str) {
  return String(str).replace(/[&<>"']/g, c => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;"
  }[c]));
}

function formatPrice(gp) {
  if (gp < 1) {
    return `${Math.round(gp * 100)} cp`;
  }
  return `${gp.toLocaleString()} gp`;
}

function getRarityClass(rarity) {
  return `rarity-${rarity.toLowerCase().replace(' ', '-')}`;
}

// ========== ICON FUNCTIONS ==========

function getIconUrl(iconId, author) {
  // Build game-icons.net URL
  // Format: https://game-icons.net/icons/{fg}/{bg}/1x1/{author}/{icon}.svg
  return `${ICON_CONFIG.baseUrl}/${ICON_CONFIG.foreground}/${ICON_CONFIG.background}/1x1/${author}/${iconId}.svg`;
}

function getItemIcon(item) {
  if (!state.icons) {
    return { type: 'fallback', value: FALLBACK_ICONS[item.category] || FALLBACK_ICONS.default };
  }
  
  const iconData = state.icons.itemIcons[String(item.id)];
  
  if (iconData && iconData.icon && iconData.author) {
    return {
      type: 'svg',
      url: getIconUrl(iconData.icon, iconData.author),
      alt: item.name
    };
  }
  
  // Fallback to emoji
  return { type: 'fallback', value: FALLBACK_ICONS[item.category] || FALLBACK_ICONS.default };
}

function renderIcon(iconInfo, size = 'normal') {
  if (iconInfo.type === 'svg') {
    return `<img src="${iconInfo.url}" alt="${escapeHtml(iconInfo.alt || '')}" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'fallbackIcon\\'>${FALLBACK_ICONS.default}</span>'">`;
  }
  return `<span class="fallbackIcon">${iconInfo.value}</span>`;
}

// ========== STORAGE ==========

function loadCart() {
  try {
    return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
  } catch {
    return [];
  }
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
}

function loadGold() {
  try {
    return parseFloat(localStorage.getItem(GOLD_KEY)) || 0;
  } catch {
    return 0;
  }
}

function saveGold(amount) {
  localStorage.setItem(GOLD_KEY, String(amount));
}

// ========== DATA LOADING ==========

async function loadData() {
  try {
    // Load shop data
    const shopRes = await fetch("data/shop.json", { cache: "no-store" });
    if (!shopRes.ok) throw new Error("Failed to load shop.json");
    state.data = await shopRes.json();
    state.items = state.data.items || [];
    state.settlements = state.data.settlements || [];
    state.shopTypes = state.data.shopTypes || [];
    
    // Load icon mappings
    try {
      const iconsRes = await fetch("data/icons.json", { cache: "no-store" });
      if (iconsRes.ok) {
        state.icons = await iconsRes.json();
        console.log(`Loaded ${Object.keys(state.icons.itemIcons).length} icon mappings`);
      }
    } catch (e) {
      console.warn("Icons not loaded, using fallbacks:", e);
    }
    
    populateFilters();
    $("currentWeek").textContent = state.weekSeed;
    
    filterAndRender();
  } catch (e) {
    console.error(e);
    showError("Could not load shop data. Make sure data/shop.json exists.");
  }
}

function showError(message) {
  $("itemsGrid").innerHTML = "";
  $("emptyState").classList.add("visible");
  $("emptyState").querySelector(".emptyTitle").textContent = "Error Loading Data";
  $("emptyState").querySelector(".emptyText").textContent = message;
}

// ========== FILTERS ==========

function populateFilters() {
  // Settlements
  const settlementSelect = $("settlement");
  settlementSelect.innerHTML = '<option value="ALL">All Settlements</option>';
  
  // Group by province
  const provinces = {};
  state.settlements.forEach(s => {
    if (!provinces[s.province]) provinces[s.province] = [];
    provinces[s.province].push(s);
  });
  
  Object.keys(provinces).sort().forEach(province => {
    const optgroup = document.createElement("optgroup");
    optgroup.label = province;
    provinces[province].sort((a, b) => a.name.localeCompare(b.name)).forEach(s => {
      const opt = document.createElement("option");
      opt.value = s.id;
      opt.textContent = s.name;
      optgroup.appendChild(opt);
    });
    settlementSelect.appendChild(optgroup);
  });
  
  // Shop types
  const shopTypeSelect = $("shopType");
  shopTypeSelect.innerHTML = '<option value="ALL">All Shops</option>';
  state.shopTypes.forEach(st => {
    const opt = document.createElement("option");
    opt.value = st.id;
    opt.textContent = `${st.icon} ${st.name}`;
    shopTypeSelect.appendChild(opt);
  });
  
  // Categories (from items)
  const categories = new Set();
  state.items.forEach(item => {
    if (item.category) categories.add(item.category);
  });
  
  const categorySelect = $("category");
  categorySelect.innerHTML = '<option value="ALL">All Categories</option>';
  [...categories].sort().forEach(cat => {
    const opt = document.createElement("option");
    opt.value = cat;
    opt.textContent = cat;
    categorySelect.appendChild(opt);
  });
}

function getFilteredItems() {
  const settlementId = $("settlement").value;
  const shopTypeId = $("shopType").value;
  const category = $("category").value;
  const rarity = $("rarity").value;
  const maxPrice = parseFloat($("maxPrice").value) || Infinity;
  const search = $("searchQuery").value.toLowerCase().trim();
  
  let items = [...state.items];
  
  // Filter by settlement's available shops
  if (settlementId !== "ALL") {
    const settlement = state.settlements.find(s => s.id === settlementId);
    if (settlement) {
      const availableShopTypes = settlement.shops || [];
      items = items.filter(item => {
        return item.shop_types.some(st => availableShopTypes.includes(st));
      });
    }
  }
  
  // Filter by shop type
  if (shopTypeId !== "ALL") {
    items = items.filter(item => item.shop_types.includes(shopTypeId));
  }
  
  // Filter by category
  if (category !== "ALL") {
    items = items.filter(item => item.category === category);
  }
  
  // Filter by rarity
  if (rarity !== "ALL") {
    items = items.filter(item => item.rarity === rarity);
  }
  
  // Filter by max price
  items = items.filter(item => item.price_gp <= maxPrice);
  
  // Filter by search
  if (search) {
    items = items.filter(item => {
      return item.name.toLowerCase().includes(search) ||
             (item.description && item.description.toLowerCase().includes(search)) ||
             (item.tags && item.tags.some(t => t.toLowerCase().includes(search)));
    });
  }
  
  // Shuffle based on week seed + settlement + shop for consistent "random" inventory
  const shuffleSeed = `${state.weekSeed}-${settlementId}-${shopTypeId}`;
  items = shuffleWithSeed(items, shuffleSeed);
  
  // Limit items based on shop context (simulate limited inventory)
  if (settlementId !== "ALL" || shopTypeId !== "ALL") {
    const itemLimit = seededRandom(shuffleSeed + "-limit");
    const maxItems = Math.floor(15 + itemLimit * 25); // 15-40 items per shop
    items = items.slice(0, maxItems);
  }
  
  return items;
}

function filterAndRender() {
  state.filtered = getFilteredItems();
  renderItems();
  updateShopInfo();
}

function updateShopInfo() {
  const settlementId = $("settlement").value;
  const shopTypeId = $("shopType").value;
  const infoEl = $("currentShopInfo");
  
  if (settlementId === "ALL" && shopTypeId === "ALL") {
    infoEl.innerHTML = '<p class="muted">Showing all available wares across the Isles.</p>';
    return;
  }
  
  let html = '';
  
  if (settlementId !== "ALL") {
    const settlement = state.settlements.find(s => s.id === settlementId);
    if (settlement) {
      html += `<div class="kv"><span class="k">Settlement</span><span class="v">${escapeHtml(settlement.name)}</span></div>`;
      html += `<div class="kv"><span class="k">Province</span><span class="v">${escapeHtml(settlement.province)}</span></div>`;
      if (settlement.clan) {
        html += `<div class="kv"><span class="k">Ruling Clan</span><span class="v">${escapeHtml(settlement.clan)}</span></div>`;
      }
      if (settlement.temple) {
        html += `<div class="kv"><span class="k">Temple</span><span class="v">${escapeHtml(settlement.temple)}</span></div>`;
      }
    }
  }
  
  if (shopTypeId !== "ALL") {
    const shopType = state.shopTypes.find(st => st.id === shopTypeId);
    if (shopType) {
      html += `<div class="kv"><span class="k">Shop Type</span><span class="v">${shopType.icon} ${escapeHtml(shopType.name)}</span></div>`;
      
      // Find shopkeeper for this location/type
      if (settlementId !== "ALL" && state.data.shopkeepers) {
        const keeper = state.data.shopkeepers.find(k => 
          k.shop_type === shopTypeId && k.settlement === settlementId
        );
        if (keeper) {
          html += `<div class="kv"><span class="k">Shopkeeper</span><span class="v">${escapeHtml(keeper.name)}</span></div>`;
          html += `<p class="small" style="margin-top:8px;font-style:italic;">"${escapeHtml(keeper.personality)}"</p>`;
        }
      }
    }
  }
  
  infoEl.innerHTML = html || '<p class="muted">Select filters to see shop details.</p>';
}

// ========== RENDERING ==========

function renderItems() {
  const grid = $("itemsGrid");
  const empty = $("emptyState");
  const countEl = $("displayedCount");
  
  countEl.textContent = state.filtered.length;
  
  if (state.filtered.length === 0) {
    grid.innerHTML = "";
    empty.classList.add("visible");
    return;
  }
  
  empty.classList.remove("visible");
  
  grid.innerHTML = state.filtered.map(item => {
    const rarityClass = getRarityClass(item.rarity);
    const stats = getItemStats(item);
    const iconInfo = getItemIcon(item);
    
    return `
      <div class="itemCard ${rarityClass}" data-id="${item.id}">
        <div class="itemIcon">
          ${renderIcon(iconInfo)}
        </div>
        <div class="itemContent">
          <div class="itemHeader">
            <div class="itemName">${escapeHtml(item.name)}</div>
            <div class="itemPrice">${formatPrice(item.price_gp)}</div>
          </div>
          <div class="itemMeta">
            <span class="itemTag rarity ${rarityClass}">${escapeHtml(item.rarity)}</span>
            <span class="itemTag">${escapeHtml(item.category)}</span>
          </div>
          ${stats ? `<div class="itemStats">${stats}</div>` : ''}
          <div class="itemDesc">${escapeHtml(item.description || '')}</div>
          <div class="itemActions">
            <button class="btn small ghost" onclick="event.stopPropagation(); showItemDetails(${item.id})">Details</button>
            <button class="btn small" onclick="event.stopPropagation(); addToCart(${item.id})">Add to Cart</button>
          </div>
        </div>
      </div>
    `;
  }).join("");
  
  // Add click handlers for cards
  grid.querySelectorAll(".itemCard").forEach(card => {
    card.addEventListener("click", () => {
      const id = parseInt(card.dataset.id);
      showItemDetails(id);
    });
  });
}

function getItemStats(item) {
  const parts = [];
  
  if (item.damage) {
    parts.push(`<strong>Damage:</strong> ${escapeHtml(item.damage)}`);
  }
  if (item.ac) {
    parts.push(`<strong>AC:</strong> ${escapeHtml(item.ac)}`);
  }
  if (item.effect) {
    const effect = item.effect.length > 60 ? item.effect.substring(0, 60) + '...' : item.effect;
    parts.push(`<strong>Effect:</strong> ${escapeHtml(effect)}`);
  }
  
  return parts.join(" • ");
}

// ========== ITEM MODAL ==========

function showItemDetails(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;
  
  const modal = $("itemModal");
  const body = $("modalBody");
  const rarityClass = getRarityClass(item.rarity);
  const iconInfo = getItemIcon(item);
  
  let propertiesHtml = '';
  if (item.properties && item.properties.length > 0) {
    propertiesHtml = `
      <div class="modalSection">
        <h4>Properties</h4>
        <ul>
          ${item.properties.map(p => `<li>${escapeHtml(p)}</li>`).join('')}
        </ul>
      </div>
    `;
  }
  
  let tagsHtml = '';
  if (item.tags && item.tags.length > 0) {
    tagsHtml = `
      <div class="modalSection">
        <h4>Tags</h4>
        <div class="modalTags">
          ${item.tags.map(t => `<span class="itemTag">${escapeHtml(t)}</span>`).join('')}
        </div>
      </div>
    `;
  }
  
  let shopTypesHtml = '';
  if (item.shop_types && item.shop_types.length > 0) {
    const shopNames = item.shop_types.map(stId => {
      const st = state.shopTypes.find(s => s.id === stId);
      return st ? `${st.icon} ${st.name}` : stId;
    });
    shopTypesHtml = `
      <div class="modalSection">
        <h4>Available At</h4>
        <div class="modalTags">
          ${shopNames.map(n => `<span class="itemTag">${escapeHtml(n)}</span>`).join('')}
        </div>
      </div>
    `;
  }
  
  body.innerHTML = `
    <div class="modalHeaderWithIcon">
      <div class="modalIcon">
        ${renderIcon(iconInfo)}
      </div>
      <div class="modalHeaderText">
        <h3 class="modalTitle">${escapeHtml(item.name)}</h3>
        <div class="modalSubtitle">
          <span class="itemTag rarity ${rarityClass}">${escapeHtml(item.rarity)}</span>
          ${item.category} ${item.type ? `• ${item.type}` : ''}
        </div>
      </div>
    </div>
    
    <div class="modalPrice">${formatPrice(item.price_gp)}</div>
    
    <div class="modalSection">
      <h4>Description</h4>
      <p>${escapeHtml(item.description || 'No description available.')}</p>
    </div>
    
    ${item.damage ? `
      <div class="modalSection">
        <h4>Damage</h4>
        <p>${escapeHtml(item.damage)}</p>
      </div>
    ` : ''}
    
    ${item.ac ? `
      <div class="modalSection">
        <h4>Armor Class</h4>
        <p>${escapeHtml(item.ac)}</p>
      </div>
    ` : ''}
    
    ${item.effect ? `
      <div class="modalSection">
        <h4>Effect</h4>
        <p>${escapeHtml(item.effect)}</p>
      </div>
    ` : ''}
    
    ${propertiesHtml}
    ${tagsHtml}
    ${shopTypesHtml}
    
    <div class="modalActions">
      <button class="btn ghost" onclick="closeModal()">Close</button>
      <button class="btn" onclick="addToCart(${item.id}); closeModal();">Add to Cart</button>
    </div>
  `;
  
  modal.classList.remove("hidden");
}

function closeModal() {
  $("itemModal").classList.add("hidden");
}

// ========== CART ==========

function addToCart(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;
  
  const existing = state.cart.find(c => c.id === itemId);
  if (existing) {
    existing.qty += 1;
  } else {
    state.cart.push({
      id: item.id,
      name: item.name,
      price_gp: item.price_gp,
      qty: 1
    });
  }
  
  saveCart();
  renderCart();
  
  // Flash the cart button
  const cartBtn = $("btnViewCart");
  cartBtn.style.transform = "scale(1.1)";
  setTimeout(() => cartBtn.style.transform = "", 150);
}

function removeFromCart(itemId) {
  state.cart = state.cart.filter(c => c.id !== itemId);
  saveCart();
  renderCart();
}

function updateCartQty(itemId, delta) {
  const item = state.cart.find(c => c.id === itemId);
  if (!item) return;
  
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(itemId);
    return;
  }
  
  saveCart();
  renderCart();
}

function clearCart() {
  if (state.cart.length === 0) return;
  if (!confirm("Clear your entire cart?")) return;
  
  state.cart = [];
  saveCart();
  renderCart();
}

function renderCart() {
  const cartItems = $("cartItems");
  const cartCount = $("cartCount");
  const subtotal = $("cartSubtotal");
  const goldWarning = $("goldWarning");
  const partyGold = parseFloat($("partyGold").value) || 0;
  
  const totalQty = state.cart.reduce((sum, c) => sum + c.qty, 0);
  const totalGp = state.cart.reduce((sum, c) => sum + (c.price_gp * c.qty), 0);
  
  cartCount.textContent = totalQty;
  subtotal.textContent = formatPrice(totalGp);
  
  if (partyGold > 0 && totalGp > partyGold) {
    goldWarning.classList.remove("hidden");
  } else {
    goldWarning.classList.add("hidden");
  }
  
  if (state.cart.length === 0) {
    cartItems.innerHTML = '<p class="muted">Your cart is empty.</p>';
    return;
  }
  
  cartItems.innerHTML = state.cart.map(item => `
    <div class="cartItem">
      <div class="cartItemInfo">
        <div class="cartItemName">${escapeHtml(item.name)}</div>
        <div class="cartItemPrice">${formatPrice(item.price_gp)} each</div>
      </div>
      <div class="cartItemQty">
        <button class="btn small ghost" onclick="updateCartQty(${item.id}, -1)">−</button>
        <span>${item.qty}</span>
        <button class="btn small ghost" onclick="updateCartQty(${item.id}, 1)">+</button>
      </div>
      <button class="cartRemove" onclick="removeFromCart(${item.id})" title="Remove">✕</button>
    </div>
  `).join("");
}

function copyCartToClipboard() {
  if (state.cart.length === 0) {
    alert("Your cart is empty!");
    return;
  }
  
  const lines = [
    "🛒 Shopping List — The Scarlett Isles",
    "═══════════════════════════════════════",
    ""
  ];
  
  let total = 0;
  state.cart.forEach(item => {
    const itemTotal = item.price_gp * item.qty;
    total += itemTotal;
    lines.push(`• ${item.name} x${item.qty} — ${formatPrice(itemTotal)}`);
  });
  
  lines.push("");
  lines.push("═══════════════════════════════════════");
  lines.push(`TOTAL: ${formatPrice(total)}`);
  lines.push("");
  lines.push(`Week: ${state.weekSeed}`);
  
  const text = lines.join("\n");
  
  navigator.clipboard.writeText(text).then(() => {
    const btn = $("btnCheckout");
    const originalText = btn.textContent;
    btn.textContent = "✓ Copied!";
    setTimeout(() => btn.textContent = originalText, 2000);
  }).catch(() => {
    alert("Could not copy to clipboard. Here's your list:\n\n" + text);
  });
}

// ========== WEEK REFRESH ==========

function refreshWeek() {
  if (!confirm("Generate a new week's inventory? This will randomize all shop contents.")) return;
  
  // Increment the week seed manually
  const parts = state.weekSeed.split("-W");
  let year = parseInt(parts[0]);
  let week = parseInt(parts[1]);
  
  week += 1;
  if (week > 52) {
    week = 1;
    year += 1;
  }
  
  state.weekSeed = `${year}-W${String(week).padStart(2, '0')}`;
  $("currentWeek").textContent = state.weekSeed;
  
  filterAndRender();
}

// ========== EVENT BINDINGS ==========

function bindEvents() {
  // Filters
  ["settlement", "shopType", "category", "rarity"].forEach(id => {
    $(id).addEventListener("change", filterAndRender);
  });
  
  $("maxPrice").addEventListener("input", debounce(filterAndRender, 300));
  $("searchQuery").addEventListener("input", debounce(filterAndRender, 300));
  
  $("btnClearFilters").addEventListener("click", () => {
    $("settlement").value = "ALL";
    $("shopType").value = "ALL";
    $("category").value = "ALL";
    $("rarity").value = "ALL";
    $("maxPrice").value = "";
    $("searchQuery").value = "";
    filterAndRender();
  });
  
  // Cart
  $("btnClearCart").addEventListener("click", clearCart);
  $("btnCheckout").addEventListener("click", copyCartToClipboard);
  $("partyGold").addEventListener("input", () => {
    saveGold(parseFloat($("partyGold").value) || 0);
    renderCart();
  });
  
  // Week refresh
  $("btnRefreshShop").addEventListener("click", refreshWeek);
  
  // Modal
  $("closeModal").addEventListener("click", closeModal);
  $("itemModal").querySelector(".modalBackdrop").addEventListener("click", closeModal);
  
  // Escape key closes modal
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeModal();
  });
  
  // View cart button (for mobile)
  $("btnViewCart").addEventListener("click", () => {
    const cartPanel = $("cartPanel");
    cartPanel.scrollIntoView({ behavior: "smooth" });
  });
}

function debounce(fn, delay) {
  let timeout;
  return function(...args) {
    clearTimeout(timeout);
    timeout = setTimeout(() => fn.apply(this, args), delay);
  };
}

// ========== INITIALIZATION ==========

async function init() {
  // Load saved data
  state.cart = loadCart();
  const savedGold = loadGold();
  if (savedGold > 0) {
    $("partyGold").value = savedGold;
  }
  
  bindEvents();
  renderCart();
  
  await loadData();
}

// Start the app
init();
