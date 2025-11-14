# Shopify Decimal Separator Fix

## What This Does

Formats prices with the correct decimal separator based on customer market:
- 🇬🇧 **UK** → DOT (£42.37)
- 🇳🇱 **Netherlands** → COMMA (€49,37)
- 🇧🇪 **Belgium** → COMMA (€49,37)

**No price changes** - just fixes the separator. Store owner controls pricing.

---

## Installation (5 minutes)

### Step 1: Duplicate Theme
1. Shopify Admin → **Online Store** → **Themes**
2. **Actions** → **Duplicate** (work on copy, not live theme)

### Step 2: Upload JavaScript
1. Duplicated theme → **Actions** → **Edit code**
2. **Assets** folder → **Add a new asset**
3. **Create a blank file**: `price-decimal-formatter.js`
4. Copy-paste content from `price-decimal-formatter.js`
5. **Save**

### Step 3: Add to Theme
1. **Layout** folder → `theme.liquid`
2. Find `</body>` tag at bottom
3. Add before it:

```liquid
{{ 'price-decimal-formatter.js' | asset_url | script_tag }}
</body>
```

4. **Save**

### Step 4: Test
1. **Preview** theme
2. Open browser console (F12)
3. Should see: `✓ Price Decimal Formatter loaded - Market: GB`
4. Check prices use correct separator

Test markets:
- `?country=GB` → prices with dot
- `?country=NL` → prices with comma
- `?country=BE` → prices with comma

### Step 5: Publish
If all good → **Actions** → **Publish**

---

## Examples

**UK customer sees:**
- £42.37
- £99.99
- £1,234.56

**NL/BE customer sees:**
- €42,37
- €99,99
- €1.234,56

---

## Troubleshooting

**Separators not changing?**

Console (F12):
```javascript
ShopifyDecimalFormatter.process()
```

**Check market detection:**
```javascript
ShopifyDecimalFormatter.detectMarket()
// Should return: 'GB', 'NL', or 'BE'
```

**Add custom price selectors:**

Edit `price-decimal-formatter.js`:
```javascript
selectors: [
  '.price',
  '.your-theme-price-class' // Add here
]
```

---

## Files Modified

- Created: `assets/price-decimal-formatter.js`
- Modified: `layout/theme.liquid`

That's it! ✅
