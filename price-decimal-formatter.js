/**
 * Shopify Price Decimal Separator Formatter
 * Fixes decimal separators based on customer market
 *
 * UK (GB) → DOT (.)  e.g., £42.37
 * NL/BE → COMMA (,)  e.g., €49,37
 *
 * Compatible with GemPages & Bucks Currency Converter
 */

(function() {
  'use strict';

  // Configuration
  const CONFIG = {
    markets: {
      'GB': { decimal: '.' },
      'NL': { decimal: ',' },
      'BE': { decimal: ',' }
    },
    selectors: [
      '.price',
      '.product-price',
      '.money',
      '[data-price]',
      '.gp-price',
      '.bucks-price',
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
   * Detect current market
   */
  function detectMarket() {
    // Try Shopify Markets API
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

    // Fallback: detect from currency
    const pageText = document.body.innerText;
    if (pageText.includes('£')) return 'GB';
    if (pageText.includes('€')) {
      const lang = document.documentElement.lang || navigator.language;
      return lang.startsWith('nl') ? 'NL' : 'BE';
    }

    return 'GB';
  }

  /**
   * Format price with correct decimal separator
   */
  function formatPrice(priceText, marketCode) {
    const market = CONFIG.markets[marketCode] || CONFIG.markets['GB'];
    const targetDecimal = market.decimal;

    // Find the last occurrence of . or , (that's the decimal separator)
    let formatted = priceText;

    // Replace the decimal separator
    // Strategy: find last . or , that has exactly 2 digits after it
    const regex = /([.,])(\d{2})(?!\d)/;
    const match = priceText.match(regex);

    if (match) {
      const currentDecimal = match[1];
      // Only replace if it's different from target
      if (currentDecimal !== targetDecimal) {
        formatted = priceText.replace(regex, targetDecimal + '$2');
      }
    }

    return formatted;
  }

  /**
   * Process a single price element
   */
  function processElement(element) {
    if (element.dataset.formatted === 'true') return;

    const originalText = element.textContent.trim();

    if (originalText && /[0-9]/.test(originalText)) {
      const market = detectMarket();
      const formatted = formatPrice(originalText, market);

      if (formatted !== originalText) {
        element.dataset.originalPrice = originalText;
        element.dataset.formatted = 'true';
        element.textContent = formatted;
      }
    }
  }

  /**
   * Process all price elements
   */
  function processAllPrices() {
    CONFIG.selectors.forEach(selector => {
      document.querySelectorAll(selector).forEach(processElement);
    });
  }

  /**
   * Watch for dynamic content
   */
  function observeDOM() {
    const observer = new MutationObserver((mutations) => {
      let shouldProcess = false;

      mutations.forEach(mutation => {
        mutation.addedNodes.forEach(node => {
          if (node.nodeType === 1) {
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
        setTimeout(processAllPrices, 100);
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
    processAllPrices();
    observeDOM();

    // Reprocess on currency/content changes
    document.addEventListener('currencyChanged', processAllPrices);
    document.addEventListener('gempages:loaded', processAllPrices);
    document.addEventListener('shopify:section:load', processAllPrices);

    console.log('✓ Price Decimal Formatter loaded - Market:', detectMarket());
  }

  // Start
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Expose API
  window.ShopifyDecimalFormatter = {
    process: processAllPrices,
    detectMarket: detectMarket
  };

})();
