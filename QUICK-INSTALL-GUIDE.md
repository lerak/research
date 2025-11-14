# Quick Installation Guide - Price Rounding to .95

## ⚡ 5-Minute Setup

### Step 1: Duplicate Your Theme (Safety First!)
1. Shopify Admin → **Online Store** → **Themes**
2. Find your live theme → **Actions** → **Duplicate**
3. Work on the duplicate (not your live theme!)

---

### Step 2: Upload JavaScript File
1. On duplicated theme: **Actions** → **Edit code**
2. In left sidebar, find **Assets** folder
3. Click **Add a new asset**
4. Choose **Create a blank file**
5. Name it exactly: `price-rounder-95.js`
6. Copy-paste the entire content from `price-rounder-95.js` file
7. Click **Save**

---

### Step 3: Add Script to Theme
1. In left sidebar, find **Layout** folder
2. Click `theme.liquid`
3. Scroll to the bottom, find `</body>` tag
4. Add this line BEFORE `</body>`:

```liquid
{{ 'price-rounder-95.js' | asset_url | script_tag }}
```

Example:
```liquid
  <!-- Your existing scripts -->

  {{ 'price-rounder-95.js' | asset_url | script_tag }}
</body>
</html>
```

5. Click **Save**

---

### Step 4: Test It!
1. Click **Preview** button (top right)
2. Navigate to any product page
3. Open browser console (Press F12)
4. You should see: `✓ Shopify Price Rounder loaded - Market: GB`
5. Check prices end in .95

Test different markets by adding to URL:
- `?country=GB` for UK
- `?country=NL` for Netherlands
- `?country=BE` for Belgium

---

### Step 5: Go Live
1. If everything looks good → **Actions** → **Publish**
2. Done! ✅

---

## 🔍 Troubleshooting

### Prices not changing?

**Quick fix:**
1. Open browser console (F12)
2. Type: `ShopifyPriceRounder.process()`
3. Press Enter

If still not working, check:
- Script is loaded (view page source, search for "price-rounder-95.js")
- No JavaScript errors in console
- Your theme uses standard price classes

### Need custom price selectors?

Edit `price-rounder-95.js`, find this section:

```javascript
selectors: [
  '.price',
  '.product-price',
  '.money',
  // Add your theme's price classes here
  '.your-custom-price-class'
]
```

---

## 📋 Testing Checklist

- [ ] Product pages show .95 prices
- [ ] Collection pages show .95 prices
- [ ] Cart page shows .95 prices
- [ ] Prices update when Bucks changes currency
- [ ] GemPages sections display .95 prices
- [ ] Mobile view works correctly
- [ ] No JavaScript errors in console

---

## 🎯 What Gets Rounded

✅ Product prices
✅ Variant prices
✅ Collection page prices
✅ Cart prices
✅ Related products
✅ GemPages sections
✅ Dynamically loaded prices

❌ Checkout page (requires Shopify Plus to edit)
❌ Order confirmation emails (controlled by Shopify)

---

## 📞 Need Help?

Common issues:

1. **"Script not loading"**
   - Clear browser cache
   - Hard refresh: Ctrl+Shift+R (Windows) or Cmd+Shift+R (Mac)

2. **"Prices rounding wrong"**
   - Check market detection: Open console, type `ShopifyPriceRounder.detectMarket()`
   - Should return 'GB', 'NL', or 'BE'

3. **"Conflict with Bucks"**
   - Ensure script loads AFTER Bucks
   - Check `theme.liquid` - our script should be near the end, after other apps

---

## 🔧 Customization Options

### Change from .95 to .99:

In `price-rounder-95.js`, find:
```javascript
function roundTo95(price) {
  const wholeUnits = Math.floor(price);
  return wholeUnits + 0.95; // Change to 0.99
}
```

### Round UP instead of DOWN:

```javascript
function roundTo95(price) {
  const wholeUnits = Math.ceil(price); // Floor → Ceil
  return wholeUnits + 0.95;
}
```

### Add more markets:

```javascript
markets: {
  'GB': { symbol: '£', decimal: '.', separator: ',' },
  'NL': { symbol: '€', decimal: ',', separator: '.' },
  'BE': { symbol: '€', decimal: ',', separator: '.' },
  'US': { symbol: '$', decimal: '.', separator: ',' } // Add US
}
```

---

## ✅ You're Done!

All prices across your store will now automatically round to .95 or ,95 based on the customer's market.

**Files you modified:**
- Created: `assets/price-rounder-95.js`
- Modified: `layout/theme.liquid`

Safe to publish when tested! 🚀
