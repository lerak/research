/**
 * Shopify Price Rounding to .95 / ,95
 * Compatible with GemPages & Bucks Currency Converter
 * Works on all pages: Product, Collection, Cart, Checkout
 *
 * UK → £XX.95
 * NL & BE → €XX,95
 */

(function() {
  'use strict';

  // Configuration
  const CONFIG = {
    markets: {
      'GB': { symbol: '£', decimal: '.', separator: ',' },
      'NL': { symbol: '€', decimal: ',', separator: '.' },
      'BE': { symbol: '€', decimal: ',', separator: '.' }
    },
    selectors: [
      '.price',
      '.product-price',
      '.money',
      '[data-price]',
      '.gp-price', // GemPages
      '.bucks-price', // Bucks Currency Converter
      '.product__price',
      '.cart-item__price',
      '.totals__total-value',
      '.product-single__price',
      '.price-item',
      '.price__regular',
      '.price__sale'
    ]
  };

  /**
   * Detect current market based on Shopify Markets or currency
   */
  function detectMarket() {
    // Try Shopify Markets API first
    if (window.Shopify && window.Shopify.country) {
      return window.Shopify.country;
    }

    // Try localization object
    if (window.localization && window.localization.country) {
      return window.localization.country.iso_code;
    }

    // Try meta tags
    const countryMeta = document.querySelector('meta[name="shopify-country"]');
    if (countryMeta) {
      return countryMeta.content;
    }

    // Fallback: detect from currency symbol in page
    const pageText = document.body.innerText;
    if (pageText.includes('£')) return 'GB';
    if (pageText.includes('€')) {
      // Check language to differentiate NL/BE
      const lang = document.documentElement.lang || navigator.language;
      return lang.startsWith('nl') ? 'NL' : 'BE';
    }

    return 'GB'; // Default fallback
  }

  /**
   * Extract numeric price from string
   */
  function extractPrice(priceText) {
    if (!priceText) return null;

    // Remove all non-numeric except decimal separators
    let cleaned = priceText.replace(/[^0-9.,]/g, '');

    // Handle European format (1.234,56 -> 1234.56)
    if (cleaned.includes(',') && cleaned.includes('.')) {
      if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
        // European format: 1.234,56
        cleaned = cleaned.replace(/\./g, '').replace(',', '.');
      } else {
        // US/UK format: 1,234.56
        cleaned = cleaned.replace(/,/g, '');
      }
    } else if (cleaned.includes(',')) {
      // Could be decimal (49,95) or thousands (1,234)
      // If only one comma and 2 digits after, it's decimal
      const parts = cleaned.split(',');
      if (parts.length === 2 && parts[1].length === 2) {
        cleaned = cleaned.replace(',', '.');
      } else {
        cleaned = cleaned.replace(/,/g, '');
      }
    }

    const price = parseFloat(cleaned);
    return isNaN(price) ? null : price;
  }

  /**
   * Round price down to .95
   */
  function roundTo95(price) {
    const wholeUnits = Math.floor(price);
    return wholeUnits + 0.95;
  }

  /**
   * Format price according to market
   */
  function formatPrice(price, marketCode) {
    const market = CONFIG.markets[marketCode] || CONFIG.markets['GB'];
    const rounded = roundTo95(price);

    // Split into whole and decimal parts
    const parts = rounded.toFixed(2).split('.');
    const whole = parts[0];
    const decimal = parts[1];

    // Add thousands separator if needed
    const wholeFormatted = whole.replace(/\B(?=(\d{3})+(?!\d))/g, market.separator);

    return `${market.symbol}${wholeFormatted}${market.decimal}${decimal}`;
  }

  /**
   * Process a single price element
   */
  function processElement(element) {
    if (element.dataset.rounded === 'true') return; // Already processed

    const originalText = element.textContent.trim();
    const price = extractPrice(originalText);

    if (price && price > 0) {
      const market = detectMarket();
      const formatted = formatPrice(price, market);

      // Store original for debugging
      element.dataset.originalPrice = originalText;
      element.dataset.rounded = 'true';
      element.textContent = formatted;
    }
  }

  /**
   * Find and process all price elements
   */
  function processAllPrices() {
    CONFIG.selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(processElement);
    });
  }

  /**
   * Watch for dynamic content (GemPages, AJAX, Bucks)
   */
  function observeDOM() {
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;

      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) { // Element node
            // Check if new node contains price elements
            CONFIG.selectors.forEach(selector => {
              if (node.matches && node.matches(selector) ||
                  node.querySelectorAll && node.querySelectorAll(selector).length) {
                shouldProcess = true;
              }
            });
          }
        });
      });

      if (shouldProcess) {
        setTimeout(processAllPrices, 100); // Debounce
      }
    });

    observer.observe(document.body, {
      childList: true,
      subtree: true
    });
  }

  /**
   * Initialize
   */
  function init() {
    // Initial processing
    processAllPrices();

    // Watch for dynamic changes
    observeDOM();

    // Reprocess on Bucks currency change
    document.addEventListener('currencyChanged', processAllPrices);

    // Reprocess on GemPages AJAX load
    document.addEventListener('gempages:loaded', processAllPrices);

    // Reprocess on Shopify Section rendering
    document.addEventListener('shopify:section:load', processAllPrices);

    // Debug mode (check console)
    console.log('✓ Shopify Price Rounder loaded - Market:', detectMarket());
  }

  // Start when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose for manual triggering if needed
  window.ShopifyPriceRounder = {
    process: processAllPrices,
    roundTo95: roundTo95,
    formatPrice: formatPrice,
    detectMarket: detectMarket
  };

})();
