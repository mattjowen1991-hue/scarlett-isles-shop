# Scarlett Isles — Merchant's Ledger v1.1

A mobile-friendly shopping companion for The Scarlett Isles D&D campaign. Now with game-icons.net SVG icons!

## What's New in v1.1

- 🎨 **SVG Icons** from [game-icons.net](https://game-icons.net) - beautiful, consistent item icons
- 📱 **Improved card layout** - icons display alongside item info
- 🎯 **80 items mapped** to specific icons

## Features

- 🏪 **Settlement-Based Shopping** — Browse shops available in each town
- 🔄 **Weekly Inventory Refresh** — Same seed = same items for everyone at the table
- 🛒 **Shopping Cart** — Track what you want to buy
- 💰 **Party Treasury** — Set your available gold and get warnings if you overspend
- 📋 **Copy to Clipboard** — Share your shopping list with the party
- 📱 **Mobile-First** — Works great on phones at the gaming table
- 🔌 **Offline Support** — PWA that works without internet once loaded

## Adding New Items

### Step 1: Add to shop.json

Edit `data/shop.json` and add items to the `items` array:

```json
{
  "id": 81,
  "name": "Blackwood Composite Bow",
  "category": "Weapons",
  "type": "Martial Ranged",
  "rarity": "Rare",
  "price_gp": 650,
  "damage": "1d10+2 piercing",
  "properties": [
    "Ammunition (range 150/600)",
    "Heavy",
    "Two-Handed"
  ],
  "description": "Layered blackwood, horn, and sinew bound under pressure and resin.",
  "effect": "Advantage on long-range attacks. No disadvantage at long range.",
  "shop_types": ["blacksmith"],
  "faction_affinity": null,
  "tags": ["Ranged", "Exceptional Craft"]
}
```

### Step 2: Add icon mapping to icons.json

Edit `data/icons.json` and add to the `itemIcons` object:

```json
"81": { "icon": "bow-arrow", "author": "lorc", "name": "Blackwood Composite Bow" }
```

### Finding Icons on game-icons.net

1. Go to [game-icons.net](https://game-icons.net)
2. Search for an appropriate icon (e.g., "bow", "sword", "potion")
3. Click on the icon you want
4. The URL will show you the icon name and author:
   - `https://game-icons.net/1x1/lorc/bow-arrow.html`
   - Icon: `bow-arrow`, Author: `lorc`

### Common Icon Examples

| Item Type | Icon | Author |
|-----------|------|--------|
| Longsword | `broadsword` | lorc |
| Shortsword | `gladius` | lorc |
| Dagger | `plain-dagger` | lorc |
| Bow | `bow-arrow` | lorc |
| Crossbow | `crossbow` | lorc |
| Axe | `battle-axe` | lorc |
| Mace | `flanged-mace` | lorc |
| Staff | `bo` | delapouite |
| Shield | `shield` | lorc |
| Leather Armor | `leather-armor` | lorc |
| Chain Mail | `chain-mail` | lorc |
| Potion | `health-potion` | lorc |
| Scroll | `scroll-unfurled` | lorc |
| Wand | `crystal-wand` | lorc |
| Backpack | `backpack` | delapouite |
| Rope | `rope-coil` | lorc |
| Torch | `torch` | lorc |
| Lantern | `lantern` | lorc |

## Icon Colors

The icons are loaded with gold color to match the Scarlett Isles theme. You can change this in `app.js`:

```javascript
const ICON_CONFIG = {
  baseUrl: "https://game-icons.net/icons",
  foreground: "f2d38a", // Gold - change for different color
  background: "transparent"
};
```

## Fallback Icons

If an icon fails to load, the app uses emoji fallbacks:
- Weapons: ⚔️
- Armor: 🛡️
- Potions: 🧪
- Scrolls: 📜
- Tools: 🔧
- Gear: 🎒

## Updating Your Existing Shop

To update from v1.0 to v1.1:

```bash
cd ~/dnd-repos/scarlett-isles-shop

# Download the new files (or copy from the ZIP)
# Replace: index.html, styles.css, app.js
# Add: data/icons.json

git add .
git commit -m "Add game-icons.net SVG support"
git push
```

## Credits

- **Icons:** [game-icons.net](https://game-icons.net) by Lorc, Delapouite & contributors (CC BY 3.0)
- **Built for:** The Scarlett Isles campaign

## License

MIT — Use it for your own campaigns!
