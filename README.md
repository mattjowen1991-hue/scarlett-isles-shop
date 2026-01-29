# Scarlett Isles — Merchant's Ledger

A mobile-friendly shopping companion for The Scarlett Isles D&D campaign. Browse shops, filter by settlement and category, build a shopping cart, and keep track of your party's gold.

## Features

- 🏪 **Settlement-Based Shopping** — Browse shops available in each town
- 🔄 **Weekly Inventory Refresh** — Same seed = same items for everyone at the table
- 🛒 **Shopping Cart** — Track what you want to buy
- 💰 **Party Treasury** — Set your available gold and get warnings if you overspend
- 📋 **Copy to Clipboard** — Share your shopping list with the party
- 📱 **Mobile-First** — Works great on phones at the gaming table
- 🔌 **Offline Support** — PWA that works without internet once loaded

## Quick Start

### Option 1: GitHub Pages (Recommended)

1. Fork this repository
2. Go to Settings → Pages
3. Set source to "main" branch
4. Your shop is live at `https://yourusername.github.io/scarlett-isles-shop/`

### Option 2: Local Development

```bash
# Clone the repo
git clone https://github.com/yourusername/scarlett-isles-shop.git
cd scarlett-isles-shop

# Serve locally (Python)
python -m http.server 8000

# Or with Node
npx serve
```

Then open `http://localhost:8000`

## File Structure

```
scarlett-isles-shop/
├── index.html          # Main HTML
├── styles.css          # Styling (matches campaign manager theme)
├── app.js              # Main application logic
├── sw.js               # Service worker for offline support
├── manifest.webmanifest # PWA manifest
├── data/
│   └── shop.json       # All items, shops, and settlements
└── README.md           # This file
```

## Customizing

### Adding Items

Edit `data/shop.json` and add items to the `items` array:

```json
{
  "id": 81,
  "name": "Your New Item",
  "category": "Weapons",
  "type": "Martial Melee",
  "rarity": "Uncommon",
  "price_gp": 100,
  "damage": "1d8 slashing",
  "properties": ["Versatile (1d10)"],
  "description": "A cool description.",
  "shop_types": ["blacksmith"],
  "faction_affinity": ["Clan Farmer"],
  "tags": ["Fire", "Aurush"]
}
```

### Adding Settlements

Add to the `settlements` array in `shop.json`:

```json
{
  "id": "new_town",
  "name": "New Town",
  "province": "Western Province",
  "clan": "Clan Farmer",
  "temple": "Temple of Aurush",
  "shops": ["blacksmith", "general", "temple_aurush"]
}
```

### Adding Shopkeepers

Add personality to your shops:

```json
{
  "name": "Old Hammish",
  "shop_type": "blacksmith",
  "settlement": "timberport",
  "personality": "Elderly. Makes the best axes in the North."
}
```

## How the Weekly Seed Works

The inventory is deterministically shuffled based on the current week. This means:

- Everyone at your table sees the **same items** during the same week
- Items change every **Monday** (based on ISO week numbers)
- You can manually refresh to simulate time passing with the "New Week" button

## Tech Stack

- Pure vanilla JavaScript (no frameworks)
- Matches the style of the other Scarlett Isles tools
- Uses localStorage for cart persistence
- CSS custom properties for theming

## Credits

Built to complement the Scarlett Isles campaign tools by hjhudsonwriter.

## License

MIT — Use it for your own campaigns!
