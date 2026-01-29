/* Scarlett Isles Merchant's Ledger v3.1 - Mobile First + Wishlist */

// ========== STATE ==========
const state = {
  world: null,
  items: null,
  currentView: 'provinces',
  selectedProvince: null,
  selectedSettlement: null,
  selectedShop: null,
  partyLevel: 7,
  cart: [],
  wishlist: [],
  filters: {
    search: '',
    rarity: 'all'
  }
};

const CART_KEY = 'si_cart_v3';
const WISHLIST_KEY = 'si_wishlist_v3';
const ICON_BASE = 'https://api.iconify.design/game-icons';
const ICON_COLOR = '%23f2d38a'; // Gold color (URL encoded #)

// ========== INIT ==========
async function init() {
  loadCart();
  loadWishlist();
  await loadData();
  bindEvents();
  render();
}

async function loadData() {
  try {
    const [worldRes, itemsRes] = await Promise.all([
      fetch('data/world.json'),
      fetch('data/items.json')
    ]);
    state.world = await worldRes.json();
    state.items = (await itemsRes.json()).items;
    state.partyLevel = state.world.meta.partyLevel || 7;
    document.getElementById('levelSlider').value = state.partyLevel;
    document.getElementById('levelDisplay').textContent = state.partyLevel;
  } catch (e) {
    console.error('Failed to load data:', e);
  }
}

// ========== CART ==========
function loadCart() {
  try {
    state.cart = JSON.parse(localStorage.getItem(CART_KEY)) || [];
  } catch {
    state.cart = [];
  }
  updateCartBadge();
}

function saveCart() {
  localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
  updateCartBadge();
}

function updateCartBadge() {
  const badge = document.getElementById('cartBadge');
  const count = state.cart.reduce((sum, item) => sum + item.qty, 0);
  badge.textContent = count;
  badge.classList.toggle('hidden', count === 0);
}

function addToCart(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;
  
  const existing = state.cart.find(c => c.id === itemId);
  if (existing) {
    existing.qty++;
  } else {
    state.cart.push({ id: item.id, name: item.name, price: item.price_gp, qty: 1 });
  }
  saveCart();
  showToast(`Added ${item.name}`);
}

function removeFromCart(itemId) {
  state.cart = state.cart.filter(c => c.id !== itemId);
  saveCart();
  renderCart();
}

function updateQty(itemId, delta) {
  const item = state.cart.find(c => c.id === itemId);
  if (!item) return;
  item.qty += delta;
  if (item.qty <= 0) {
    removeFromCart(itemId);
  } else {
    saveCart();
    renderCart();
  }
}

function clearCart() {
  if (state.cart.length === 0) return;
  if (confirm('Clear your cart?')) {
    state.cart = [];
    saveCart();
    renderCart();
  }
}

function copyCart() {
  if (state.cart.length === 0) {
    showToast('Cart is empty');
    return;
  }
  
  let text = '🛒 Shopping List - The Scarlett Isles\n';
  text += '━━━━━━━━━━━━━━━━━━━━━━\n';
  let total = 0;
  state.cart.forEach(item => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    text += `• ${item.name} x${item.qty} — ${subtotal} gp\n`;
  });
  text += '━━━━━━━━━━━━━━━━━━━━━━\n';
  text += `TOTAL: ${total} gp`;
  
  navigator.clipboard.writeText(text).then(() => {
    showToast('Copied to clipboard!');
  }).catch(() => {
    showToast('Failed to copy');
  });
}

// ========== WISHLIST ==========
function loadWishlist() {
  try {
    state.wishlist = JSON.parse(localStorage.getItem(WISHLIST_KEY)) || [];
  } catch {
    state.wishlist = [];
  }
  updateWishlistBadge();
}

function saveWishlist() {
  localStorage.setItem(WISHLIST_KEY, JSON.stringify(state.wishlist));
  updateWishlistBadge();
}

function updateWishlistBadge() {
  const badge = document.getElementById('wishlistBadge');
  if (badge) {
    badge.textContent = state.wishlist.length;
    badge.classList.toggle('hidden', state.wishlist.length === 0);
  }
}

function isInWishlist(itemId) {
  return state.wishlist.includes(itemId);
}

function toggleWishlist(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;
  
  if (isInWishlist(itemId)) {
    state.wishlist = state.wishlist.filter(id => id !== itemId);
    showToast(`Removed ${item.name} from wishlist`);
  } else {
    state.wishlist.push(itemId);
    showToast(`Added ${item.name} to wishlist`);
  }
  saveWishlist();
  
  // Update modal button if open
  const wishBtn = document.getElementById('modalWishlistBtn');
  if (wishBtn) {
    wishBtn.innerHTML = isInWishlist(itemId) ? '❤️ In Wishlist' : '🤍 Add to Wishlist';
    wishBtn.classList.toggle('in-wishlist', isInWishlist(itemId));
  }
}

function removeFromWishlist(itemId) {
  state.wishlist = state.wishlist.filter(id => id !== itemId);
  saveWishlist();
  renderWishlist();
}

// ========== NAVIGATION ==========
function navigate(view, data = {}) {
  state.currentView = view;
  
  if (data.province !== undefined) state.selectedProvince = data.province;
  if (data.settlement !== undefined) state.selectedSettlement = data.settlement;
  if (data.shop !== undefined) state.selectedShop = data.shop;
  
  render();
  window.scrollTo(0, 0);
}

function goBack() {
  switch (state.currentView) {
    case 'settlements':
      navigate('provinces');
      break;
    case 'shops':
      navigate('settlements');
      break;
    case 'items':
      navigate('shops');
      break;
    case 'wishlist':
      navigate('provinces');
      break;
  }
}

// ========== RENDER ==========
function render() {
  // Update back button
  const backBtn = document.getElementById('btnBack');
  backBtn.classList.toggle('hidden', state.currentView === 'provinces');
  
  // Update title
  const title = document.getElementById('pageTitle');
  switch (state.currentView) {
    case 'provinces':
      title.textContent = 'The Scarlett Isles';
      break;
    case 'settlements':
      title.textContent = state.selectedProvince?.name || 'Settlements';
      break;
    case 'shops':
      title.textContent = state.selectedSettlement?.name || 'Shops';
      break;
    case 'items':
      const shopType = state.world.shopTypes.find(s => s.id === state.selectedShop);
      title.textContent = shopType?.name || 'Items';
      break;
    case 'wishlist':
      title.textContent = 'Wishlist';
      break;
  }
  
  // Hide all views
  document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
  
  // Show current view
  const viewId = `view${state.currentView.charAt(0).toUpperCase() + state.currentView.slice(1)}`;
  document.getElementById(viewId)?.classList.add('active');
  
  // Render view content
  switch (state.currentView) {
    case 'provinces':
      renderProvinces();
      break;
    case 'settlements':
      renderSettlements();
      break;
    case 'shops':
      renderShops();
      break;
    case 'items':
      renderItems();
      break;
    case 'wishlist':
      renderWishlist();
      break;
  }
}

function renderProvinces() {
  const container = document.getElementById('provinceList');
  container.innerHTML = state.world.provinces.map(p => `
    <div class="card" style="--card-accent: ${p.color}" onclick="selectProvince('${p.id}')">
      <div class="card-title">${p.name}</div>
      <div class="card-subtitle">${p.clan || 'Lawless Territory'}</div>
      <div class="card-desc">${p.description}</div>
      <div class="card-meta">
        ${p.temple ? `<span class="meta-tag">🛕 ${p.temple}</span>` : ''}
        <span class="meta-tag">📍 ${p.settlements.length} settlements</span>
      </div>
    </div>
  `).join('');
}

function selectProvince(provinceId) {
  const province = state.world.provinces.find(p => p.id === provinceId);
  navigate('settlements', { province });
}

function renderSettlements() {
  const province = state.selectedProvince;
  
  document.getElementById('provinceInfo').innerHTML = `
    <h2>${province.name}</h2>
    <p>${province.description}</p>
    ${province.clan ? `<span class="clan-tag">${province.clan} • Temple of ${province.temple}</span>` : '<span class="clan-tag">⚠️ No clan law here</span>'}
  `;
  
  const settlements = state.world.settlements.filter(s => s.province === province.id);
  const container = document.getElementById('settlementList');
  
  container.innerHTML = settlements.map(s => `
    <div class="card" style="--card-accent: ${province.color}" onclick="selectSettlement('${s.id}')">
      <div class="card-title">${s.name}</div>
      <div class="card-meta">
        ${s.shops.map(shopId => {
          const shop = state.world.shopTypes.find(st => st.id === shopId);
          return `<span class="meta-tag">${shop?.icon || '🏪'}</span>`;
        }).join('')}
      </div>
    </div>
  `).join('');
}

function selectSettlement(settlementId) {
  const settlement = state.world.settlements.find(s => s.id === settlementId);
  navigate('shops', { settlement });
}

function renderShops() {
  const settlement = state.selectedSettlement;
  const province = state.selectedProvince;
  
  document.getElementById('settlementInfo').innerHTML = `
    <h2>${settlement.name}</h2>
    <p>${province.name} • ${province.clan || 'Lawless Territory'}</p>
  `;
  
  const container = document.getElementById('shopList');
  container.innerHTML = settlement.shops.map(shopId => {
    const shop = state.world.shopTypes.find(st => st.id === shopId);
    if (!shop) return '';
    return `
      <div class="card shop-card ${shop.illegal ? 'illegal' : ''}" onclick="selectShop('${shop.id}')">
        <div class="card-icon">${shop.icon}</div>
        <div class="card-title">${shop.name}</div>
        ${shop.illegal ? '<div class="card-desc" style="color: var(--scarlet)">⚠️ Illegal goods - Warden risk</div>' : ''}
      </div>
    `;
  }).join('');
}

function selectShop(shopId) {
  navigate('items', { shop: shopId });
}

function renderItems() {
  const shop = state.world.shopTypes.find(s => s.id === state.selectedShop);
  const settlement = state.selectedSettlement;
  const province = state.selectedProvince;
  
  document.getElementById('shopInfo').innerHTML = `
    <h2>${shop.icon} ${shop.name}</h2>
    <p>${settlement.name}, ${province.name}</p>
    ${shop.illegal ? '<p style="color: var(--scarlet); margin-top: 8px;">⚠️ These goods are illegal in most provinces</p>' : ''}
  `;
  
  let items = state.items.filter(item => {
    if (!item.shop_types.includes(state.selectedShop)) return false;
    if (item.provinces && !item.provinces.includes(province.id)) return false;
    if (item.level_min && item.level_min > state.partyLevel) return false;
    
    if (state.filters.search) {
      const search = state.filters.search.toLowerCase();
      if (!item.name.toLowerCase().includes(search) && 
          !(item.description || '').toLowerCase().includes(search)) {
        return false;
      }
    }
    
    if (state.filters.rarity !== 'all' && item.rarity !== state.filters.rarity) {
      return false;
    }
    
    return true;
  });
  
  items.sort((a, b) => a.price_gp - b.price_gp);
  
  const container = document.getElementById('itemList');
  const emptyState = document.getElementById('emptyState');
  
  if (items.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  container.innerHTML = items.map(item => renderItemCard(item)).join('');
}

function renderItemCard(item) {
  const rarityClass = item.rarity.toLowerCase().replace(' ', '-');
  const isGoodForParty = checkGoodForParty(item);
  const inWishlist = isInWishlist(item.id);
  
  return `
    <div class="item-card rarity-${rarityClass}" onclick="showItemDetail(${item.id})">
      <div class="item-icon">
  <img src="${ICON_BASE}/${item.icon || 'swap-bag'}.svg?color=${ICON_COLOR}"
       onerror="this.style.display='none'" alt="">
</div>
      <div class="item-info">
        <div class="item-name">${item.name}</div>
        <div class="item-type">${item.category} • ${item.rarity}</div>
        <div class="item-price">${item.price_gp} gp</div>
      </div>
      <div class="item-badges">
        ${isGoodForParty ? '<span class="badge-star" title="Good for party">⭐</span>' : ''}
        ${inWishlist ? '<span class="badge-heart" title="In wishlist">❤️</span>' : ''}
      </div>
      <div class="item-actions">
        <button class="add-btn" onclick="event.stopPropagation(); addToCart(${item.id})">+</button>
      </div>
    </div>
  `;
}

function checkGoodForParty(item) {
  if (!item.good_for || item.good_for.length === 0) return false;
  const partyTags = state.world.party.flatMap(p => p.tags);
  return item.good_for.some(tag => partyTags.includes(tag));
}

// ========== WISHLIST VIEW ==========
function renderWishlist() {
  const container = document.getElementById('wishlistList');
  const emptyState = document.getElementById('wishlistEmpty');
  
  if (state.wishlist.length === 0) {
    container.innerHTML = '';
    emptyState.classList.remove('hidden');
    return;
  }
  
  emptyState.classList.add('hidden');
  
  const wishlistItems = state.wishlist.map(id => state.items.find(i => i.id === id)).filter(Boolean);
  
  container.innerHTML = wishlistItems.map(item => {
    const availability = getItemAvailability(item);
    const rarityClass = item.rarity.toLowerCase().replace(' ', '-');
    
    return `
      <div class="wishlist-item rarity-${rarityClass}">
        <div class="item-icon">
  <img src="${ICON_BASE}/${item.icon || 'swap-bag'}.svg?color=${ICON_COLOR}"
       onerror="this.style.display='none'" alt="">
</div>
        <div class="item-info">
          <div class="item-name">${item.name}</div>
          <div class="item-type">${item.category} • ${item.rarity}</div>
          <div class="item-price">${item.price_gp} gp</div>
          <div class="item-availability ${availability.length > 0 ? 'available' : 'unavailable'}">
            ${availability.length > 0 
              ? `✓ Available in: ${availability.slice(0, 2).join(', ')}${availability.length > 2 ? '...' : ''}`
              : '✗ Not currently available'}
          </div>
        </div>
        <div class="wishlist-actions">
          <button class="remove-wishlist-btn" onclick="removeFromWishlist(${item.id})">✕</button>
        </div>
      </div>
    `;
  }).join('');
}

function getItemAvailability(item) {
  const locations = [];
  
  state.world.settlements.forEach(settlement => {
    const province = state.world.provinces.find(p => p.id === settlement.province);
    
    // Check if item is available in this settlement
    const shopMatch = settlement.shops.some(shopId => item.shop_types.includes(shopId));
    const provinceMatch = !item.provinces || item.provinces.includes(province.id);
    
    if (shopMatch && provinceMatch) {
      locations.push(settlement.name);
    }
  });
  
  return locations;
}

// ========== ITEM MODAL ==========
function showItemDetail(itemId) {
  const item = state.items.find(i => i.id === itemId);
  if (!item) return;
  
  const rarityClass = item.rarity.toLowerCase().replace(' ', '-');
  const inWishlist = isInWishlist(itemId);
  
  let html = `
    <div class="modal-item-header">
      <div class="modal-icon">
  <img src="${ICON_BASE}/${item.icon || 'swap-bag'}.svg?color=${ICON_COLOR}"
       onerror="this.style.display='none'" alt="">
</div>
      <div class="modal-title-area">
        <div class="modal-title">${item.name}</div>
        <div class="modal-subtitle">
          <span class="rarity-tag ${rarityClass}">${item.rarity}</span>
          ${item.category}
        </div>
      </div>
    </div>
    
    <div class="modal-price">${item.price_gp} gp</div>
  `;
  
  if (item.description) {
    html += `
      <div class="modal-section">
        <h4>Description</h4>
        <p>${item.description}</p>
      </div>
    `;
  }
  
  if (item.damage) {
    html += `
      <div class="modal-section">
        <h4>Damage</h4>
        <p>${item.damage}</p>
      </div>
    `;
  }
  
  if (item.ac) {
    html += `
      <div class="modal-section">
        <h4>Armor Class</h4>
        <p>${item.ac}</p>
      </div>
    `;
  }
  
  if (item.effect) {
    html += `
      <div class="modal-section">
        <h4>Effect</h4>
        <p>${item.effect}</p>
      </div>
    `;
  }
  
  if (item.properties && item.properties.length > 0) {
    html += `
      <div class="modal-section">
        <h4>Properties</h4>
        <div class="modal-tags">
          ${item.properties.map(p => `<span class="modal-tag">${p}</span>`).join('')}
        </div>
      </div>
    `;
  }
  
  if (item.tags && item.tags.length > 0) {
    html += `
      <div class="modal-section">
        <h4>Tags</h4>
        <div class="modal-tags">
          ${item.tags.map(t => `<span class="modal-tag ${t === 'Illegal' ? 'illegal' : ''}">${t}</span>`).join('')}
        </div>
      </div>
    `;
  }
  
  if (item.good_for && item.good_for.length > 0) {
    const goodForNames = state.world.party
      .filter(p => item.good_for.some(tag => p.tags.includes(tag)))
      .map(p => p.name);
    
    if (goodForNames.length > 0) {
      html += `
        <div class="modal-section">
          <h4>⭐ Good For</h4>
          <p>${goodForNames.join(', ')}</p>
        </div>
      `;
    }
  }
  
  html += `
    <div class="modal-actions">
      <button id="modalWishlistBtn" class="btn-wishlist ${inWishlist ? 'in-wishlist' : ''}" onclick="toggleWishlist(${item.id})">
        ${inWishlist ? '❤️ In Wishlist' : '🤍 Add to Wishlist'}
      </button>
      <button class="btn-primary" onclick="addToCart(${item.id}); closeModal();">Add to Cart</button>
    </div>
  `;
  
  document.getElementById('modalBody').innerHTML = html;
  document.getElementById('itemModal').classList.remove('hidden');
  document.getElementById('modalOverlay').classList.remove('hidden');
}

function closeModal() {
  document.getElementById('itemModal').classList.add('hidden');
  document.getElementById('modalOverlay').classList.add('hidden');
}

// ========== CART DRAWER ==========
function openCart() {
  renderCart();
  document.getElementById('cartDrawer').classList.add('show');
  document.getElementById('cartDrawer').classList.remove('hidden');
  document.getElementById('cartOverlay').classList.remove('hidden');
}

function closeCart() {
  document.getElementById('cartDrawer').classList.remove('show');
  setTimeout(() => {
    document.getElementById('cartDrawer').classList.add('hidden');
    document.getElementById('cartOverlay').classList.add('hidden');
  }, 300);
}

function renderCart() {
  const container = document.getElementById('cartList');
  const totalEl = document.getElementById('cartTotal');
  
  if (state.cart.length === 0) {
    container.innerHTML = '<p class="empty-cart">Your cart is empty</p>';
    totalEl.textContent = '0 gp';
    return;
  }
  
  let total = 0;
  container.innerHTML = state.cart.map(item => {
    const subtotal = item.price * item.qty;
    total += subtotal;
    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <div class="cart-item-name">${item.name}</div>
          <div class="cart-item-price">${item.price} gp each</div>
        </div>
        <div class="cart-item-qty">
          <button class="qty-btn" onclick="updateQty(${item.id}, -1)">−</button>
          <span>${item.qty}</span>
          <button class="qty-btn" onclick="updateQty(${item.id}, 1)">+</button>
        </div>
      </div>
    `;
  }).join('');
  
  totalEl.textContent = `${total} gp`;
}

// ========== TOAST ==========
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.remove('hidden');
  
  setTimeout(() => {
    toast.classList.add('hidden');
  }, 2000);
}

// ========== EVENTS ==========
function bindEvents() {
  document.getElementById('btnBack').addEventListener('click', goBack);
  
  document.getElementById('btnCart').addEventListener('click', openCart);
  document.getElementById('closeCart').addEventListener('click', closeCart);
  document.getElementById('cartOverlay').addEventListener('click', closeCart);
  document.getElementById('btnClearCart').addEventListener('click', clearCart);
  document.getElementById('btnCopyCart').addEventListener('click', copyCart);
  
  document.getElementById('btnWishlist').addEventListener('click', () => navigate('wishlist'));
  
  document.getElementById('closeModal').addEventListener('click', closeModal);
  document.getElementById('modalOverlay').addEventListener('click', closeModal);
  
  document.getElementById('searchInput').addEventListener('input', (e) => {
    state.filters.search = e.target.value;
    renderItems();
  });
  
  document.getElementById('filterRarity').addEventListener('change', (e) => {
    state.filters.rarity = e.target.value;
    renderItems();
  });
  
  document.getElementById('levelSlider').addEventListener('input', (e) => {
    state.partyLevel = parseInt(e.target.value);
    document.getElementById('levelDisplay').textContent = state.partyLevel;
    renderItems();
  });
}

// ========== START ==========
document.addEventListener('DOMContentLoaded', init);