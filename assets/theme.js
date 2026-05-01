/* ============================================================
   MAISON COEUR — Theme JS
   ============================================================ */

'use strict';

/* --- Locale / Pays Selector --------------------------------- */

class LocaleSelector {
  constructor() {
    const wrap = document.querySelector('[data-localization]');
    if (!wrap) return;

    this.btn = wrap.querySelector('[data-locale-btn]');
    this.dropdown = wrap.querySelector('[data-locale-dropdown]');
    if (!this.btn || !this.dropdown) return;

    this.btn.addEventListener('click', () => this.toggle());

    document.addEventListener('click', e => {
      if (!wrap.contains(e.target)) this.close();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
    });
  }

  toggle() {
    const open = this.dropdown.classList.contains('is-open');
    open ? this.close() : this.open();
  }

  open() {
    this.dropdown.classList.add('is-open');
    this.dropdown.setAttribute('aria-hidden', 'false');
    this.btn.setAttribute('aria-expanded', 'true');
  }

  close() {
    this.dropdown.classList.remove('is-open');
    this.dropdown.setAttribute('aria-hidden', 'true');
    this.btn.setAttribute('aria-expanded', 'false');
  }
}

/* --- Mega-Menu (hover + focus) ------------------------------ */

class MegaMenu {
  constructor() {
    this.items = document.querySelectorAll('[data-nav-item]');
    if (!this.items.length) return;

    this.items.forEach(item => {
      const link = item.querySelector('[data-nav-link]');
      const dropdown = item.querySelector('[data-nav-dropdown]');
      if (!link || !dropdown) return;

      let leaveTimer = null;

      const show = () => {
        clearTimeout(leaveTimer);
        dropdown.setAttribute('aria-hidden', 'false');
        link.setAttribute('aria-expanded', 'true');
      };

      const hide = () => {
        leaveTimer = setTimeout(() => {
          dropdown.setAttribute('aria-hidden', 'true');
          link.setAttribute('aria-expanded', 'false');
        }, 120);
      };

      item.addEventListener('mouseenter', show);
      item.addEventListener('mouseleave', hide);
      dropdown.addEventListener('mouseenter', () => clearTimeout(leaveTimer));
      dropdown.addEventListener('mouseleave', hide);

      link.addEventListener('focus', show);
      link.addEventListener('blur', () => {
        leaveTimer = setTimeout(() => {
          if (!item.contains(document.activeElement)) hide();
        }, 50);
      });
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') {
        this.items.forEach(item => {
          const link = item.querySelector('[data-nav-link]');
          const dropdown = item.querySelector('[data-nav-dropdown]');
          if (dropdown) dropdown.setAttribute('aria-hidden', 'true');
          if (link) link.setAttribute('aria-expanded', 'false');
        });
      }
    });
  }
}

/* --- Search Overlay ----------------------------------------- */

class SearchOverlay {
  constructor() {
    this.overlay = document.getElementById('SearchOverlay');
    this.openBtns = document.querySelectorAll('[data-search-toggle]');
    this.closeBtns = document.querySelectorAll('[data-search-close]');
    this.input = this.overlay?.querySelector('[data-search-input]');

    if (!this.overlay) return;

    this.openBtns.forEach(btn => btn.addEventListener('click', () => this.open()));
    this.closeBtns.forEach(btn => btn.addEventListener('click', () => this.close()));

    this.overlay.addEventListener('click', e => {
      if (e.target === this.overlay) this.close();
    });

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
    });
  }

  open() {
    this.overlay.classList.add('is-open');
    this.overlay.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    setTimeout(() => this.input?.focus(), 60);
  }

  close() {
    this.overlay.classList.remove('is-open');
    this.overlay.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  }
}

/* --- Availability Toggle ------------------------------------ */

class AvailabilityToggle {
  constructor() {
    this.btn = document.querySelector('[data-availability-toggle]');
    if (!this.btn) return;

    this.cards = document.querySelectorAll('[data-product-available]');
    this.countEl = document.querySelector('[data-product-count]');
    this.isActive = false;

    this.btn.addEventListener('click', () => this.toggle());
  }

  toggle() {
    this.isActive = !this.isActive;
    this.btn.setAttribute('aria-checked', this.isActive);

    this.cards.forEach(card => {
      const available = card.dataset.productAvailable === 'true';
      if (this.isActive && !available) {
        card.setAttribute('data-hide-unavailable', '');
      } else {
        card.removeAttribute('data-hide-unavailable');
      }
    });

    if (this.countEl) {
      if (this.isActive) {
        this.countEl.textContent = Array.from(this.cards)
          .filter(c => c.dataset.productAvailable === 'true').length;
      } else {
        this.countEl.textContent = this.cards.length;
      }
    }
  }
}

/* --- Sort Select -------------------------------------------- */

class CollectionSort {
  constructor() {
    const select = document.querySelector('[data-sort-select]');
    if (!select) return;

    select.addEventListener('change', () => {
      const url = new URL(window.location.href);
      url.searchParams.set('sort_by', select.value);
      window.location.href = url.toString();
    });
  }
}

/* --- Product Gallery ---------------------------------------- */

class ProductGallery {
  constructor() {
    const gallery = document.querySelector('[data-gallery-main]');
    if (!gallery) return;

    this.slides = Array.from(gallery.querySelectorAll('[data-slide-index]'));
    this.thumbs = Array.from(document.querySelectorAll('[data-thumb-index]'));
    if (!this.slides.length) return;

    this.current = 0;

    this.thumbs.forEach(thumb => {
      thumb.addEventListener('click', () => {
        this.goTo(parseInt(thumb.dataset.thumbIndex, 10));
      });
    });

    let startX = 0;
    gallery.addEventListener('touchstart', e => { startX = e.touches[0].clientX; }, { passive: true });
    gallery.addEventListener('touchend', e => {
      const dx = e.changedTouches[0].clientX - startX;
      if (Math.abs(dx) > 50) {
        if (dx < 0) this.goTo(Math.min(this.current + 1, this.slides.length - 1));
        else this.goTo(Math.max(this.current - 1, 0));
      }
    });
  }

  goTo(index) {
    this.slides[this.current].classList.remove('is-active');
    if (this.thumbs[this.current]) {
      this.thumbs[this.current].classList.remove('is-active');
      this.thumbs[this.current].setAttribute('aria-pressed', 'false');
    }

    this.current = index;
    this.slides[this.current].classList.add('is-active');
    if (this.thumbs[this.current]) {
      this.thumbs[this.current].classList.add('is-active');
      this.thumbs[this.current].setAttribute('aria-pressed', 'true');
    }
  }
}

/* --- Product Accordions ------------------------------------- */

class ProductAccordions {
  constructor() {
    const container = document.querySelector('[data-product-accordions]');
    if (!container) return;

    container.querySelectorAll('[data-accordion]').forEach(accordion => {
      const trigger = accordion.querySelector('[data-accordion-trigger]');
      const body = accordion.querySelector('.product-accordion__body');
      if (!trigger || !body) return;

      trigger.addEventListener('click', () => {
        const isOpen = accordion.classList.contains('is-open');

        if (isOpen) {
          accordion.classList.remove('is-open');
          trigger.setAttribute('aria-expanded', 'false');
          body.setAttribute('aria-hidden', 'true');
        } else {
          accordion.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
          body.setAttribute('aria-hidden', 'false');
        }
      });
    });
  }
}

/* --- Product Options & Variant Picker ----------------------- */

class VariantPicker {
  constructor() {
    const form = document.querySelector('[data-product-form]');
    const addForm = document.querySelector('[data-add-to-cart-form]');
    if (!form || !addForm) return;

    this.product = null;
    this.fetchProductData();

    form.querySelectorAll('[data-option-position]').forEach(input => {
      input.addEventListener('change', () => this.onOptionChange());
    });
  }

  async fetchProductData() {
    const productEl = document.querySelector('[data-product-id]');
    if (!productEl) return;

    const handle = window.location.pathname.split('/products/')[1];
    if (!handle) return;

    try {
      const res = await fetch(`/products/${handle}.js`);
      this.product = await res.json();
    } catch (_) {}
  }

  onOptionChange() {
    if (!this.product) return;

    const form = document.querySelector('[data-product-form]');
    if (!form) return;

    const selectedOptions = [];
    const positions = [...new Set(
      Array.from(form.querySelectorAll('[data-option-position]')).map(i => i.dataset.optionPosition)
    )];

    positions.forEach(pos => {
      const checked = form.querySelector(`[data-option-position="${pos}"]:checked`);
      if (checked) selectedOptions.push(checked.value);
    });

    const variant = this.product.variants.find(v =>
      v.options.every((opt, i) => opt === selectedOptions[i])
    );

    if (!variant) return;

    const priceEl = document.querySelector('[data-product-price] .product-details__price-value');
    if (priceEl) priceEl.textContent = this.formatMoney(variant.price);

    const addBtn = document.querySelector('[data-add-to-cart]');
    if (addBtn) {
      addBtn.disabled = !variant.available;
      addBtn.textContent = variant.available ? 'Ajouter au panier' : 'Pièce vendue';
    }

    const buyNowBtn = document.querySelector('#BuyNowForm [data-variant-id-buy]');
    if (buyNowBtn) buyNowBtn.value = variant.id;

    const buyNowForm = document.getElementById('BuyNowForm');
    if (buyNowForm) buyNowForm.style.display = variant.available ? '' : 'none';

    document.querySelectorAll('[data-variant-id], [data-variant-id-add]').forEach(el => {
      el.value = variant.id;
    });

    const url = new URL(window.location.href);
    url.searchParams.set('variant', variant.id);
    window.history.replaceState({}, '', url.toString());
  }

  formatMoney(cents) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  }
}

/* --- Add to Cart -------------------------------------------- */

class CartManager {
  constructor() {
    this.drawer = document.getElementById('CartDrawer');
    this.overlay = this.drawer?.querySelector('.cart-drawer__overlay');
    this.closeBtn = this.drawer?.querySelector('.cart-drawer__close');
    this.cartToggleBtn = document.querySelector('[data-cart-toggle]');
    this.itemsContainer = document.getElementById('CartItems');
    this.subtotalEl = document.getElementById('CartSubtotal');
    this.cartCountEls = document.querySelectorAll('[data-cart-count]');

    if (!this.drawer) return;

    this.cartToggleBtn?.addEventListener('click', () => this.open());
    this.closeBtn?.addEventListener('click', () => this.close());
    this.overlay?.addEventListener('click', () => this.close());

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
    });

    document.querySelectorAll('[data-add-to-cart-form]').forEach(form => {
      form.addEventListener('submit', e => this.onAddToCart(e, form));
    });
  }

  async onAddToCart(e, form) {
    e.preventDefault();
    const btn = form.querySelector('[data-add-to-cart]');
    if (!btn || btn.disabled) return;

    const originalText = btn.textContent;
    btn.disabled = true;
    btn.textContent = 'Ajout…';

    const variantId = form.querySelector('[data-variant-id-add]')?.value;
    if (!variantId) return;

    try {
      const res = await fetch('/cart/add.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
        body: JSON.stringify({ items: [{ id: variantId, quantity: 1 }] })
      });

      if (!res.ok) throw new Error('Add to cart failed');

      await this.refreshCart();
      this.open();
    } catch (err) {
      console.error(err);
    } finally {
      btn.disabled = false;
      btn.textContent = originalText;
    }
  }

  async refreshCart() {
    try {
      const res = await fetch('/cart.js');
      const cart = await res.json();

      this.cartCountEls.forEach(el => {
        el.textContent = cart.item_count;
        el.style.display = cart.item_count > 0 ? '' : 'none';
      });

      document.body.dataset.cartCount = cart.item_count;

      if (this.subtotalEl) {
        this.subtotalEl.textContent = this.formatMoney(cart.total_price);
      }

      if (this.itemsContainer) {
        if (cart.item_count === 0) {
          this.itemsContainer.innerHTML = '<p style="font-size:0.78rem;color:rgba(17,17,17,0.4);letter-spacing:0.04em;padding:16px 0;">Votre panier est vide.</p>';
        } else {
          this.itemsContainer.innerHTML = cart.items.map(item => this.renderItem(item)).join('');
          this.itemsContainer.querySelectorAll('[data-remove-item]').forEach(btn => {
            btn.addEventListener('click', () => this.removeItem(btn.dataset.itemKey));
          });
        }
      }
    } catch (err) {
      console.error(err);
    }
  }

  renderItem(item) {
    const img = item.image
      ? `<img src="${item.image.replace(/(\.\w+)$/, '_100x125$1')}" alt="${this.escapeHtml(item.product_title)}" style="width:70px;height:88px;object-fit:cover;background:#E8E8E6;" loading="lazy">`
      : '';

    const variantTitle = item.variant_title && item.variant_title !== 'Default Title'
      ? `<p style="font-size:0.68rem;color:rgba(17,17,17,0.45);margin-top:3px;">${this.escapeHtml(item.variant_title)}</p>`
      : '';

    return `
      <div style="display:grid;grid-template-columns:70px 1fr;gap:14px;padding:16px 0;border-bottom:1px solid rgba(17,17,17,0.06);">
        <a href="${item.url}">${img}</a>
        <div style="display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <a href="${item.url}" style="font-size:0.72rem;font-weight:300;letter-spacing:0.06em;text-transform:uppercase;color:#111111;">${this.escapeHtml(item.product_title)}</a>
            ${variantTitle}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:0.75rem;font-weight:300;color:#111111;">${this.formatMoney(item.final_line_price)}</span>
            <button data-remove-item data-item-key="${item.key}" style="font-size:0.62rem;font-weight:300;letter-spacing:0.1em;text-transform:uppercase;color:rgba(17,17,17,0.45);text-decoration:underline;text-underline-offset:3px;">Retirer</button>
          </div>
        </div>
      </div>
    `;
  }

  async removeItem(key) {
    try {
      await fetch('/cart/change.js', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: key, quantity: 0 })
      });
      await this.refreshCart();
    } catch (err) {
      console.error(err);
    }
  }

  open() {
    this.drawer.classList.add('is-open');
    this.drawer.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    this.closeBtn?.focus();
    this.refreshCart();
  }

  close() {
    this.drawer.classList.remove('is-open');
    this.drawer.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    this.cartToggleBtn?.focus();
  }

  formatMoney(cents) {
    return new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' }).format(cents / 100);
  }

  escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}

/* --- Mobile Menu -------------------------------------------- */

class MobileMenu {
  constructor() {
    this.menu = document.getElementById('MobileMenu');
    this.openBtn = document.querySelector('.site-header__mobile-menu');
    this.closeBtn = document.querySelector('[data-menu-close]');
    this.overlay = document.querySelector('[data-menu-overlay]');

    if (!this.menu) return;

    this.openBtn?.addEventListener('click', () => this.open());
    this.closeBtn?.addEventListener('click', () => this.close());
    this.overlay?.addEventListener('click', () => this.close());

    document.addEventListener('keydown', e => {
      if (e.key === 'Escape') this.close();
    });
  }

  open() {
    this.menu.classList.add('is-open');
    this.menu.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
    this.openBtn?.setAttribute('aria-expanded', 'true');
    this.closeBtn?.focus();
  }

  close() {
    this.menu.classList.remove('is-open');
    this.menu.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    this.openBtn?.setAttribute('aria-expanded', 'false');
    this.openBtn?.focus();
  }
}

/* --- Cart Page quantity controls ---------------------------- */

class CartPage {
  constructor() {
    const form = document.getElementById('CartPageForm');
    if (!form) return;

    form.querySelectorAll('[data-qty-decrease]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = btn.parentElement.querySelector('[data-qty-input]');
        if (!input) return;
        const val = Math.max(0, parseInt(input.value, 10) - 1);
        input.value = val;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });

    form.querySelectorAll('[data-qty-increase]').forEach(btn => {
      btn.addEventListener('click', () => {
        const input = btn.parentElement.querySelector('[data-qty-input]');
        if (!input) return;
        input.value = parseInt(input.value, 10) + 1;
        input.dispatchEvent(new Event('change', { bubbles: true }));
      });
    });
  }
}

/* --- Product Shipping Country Selector ---------------------- */

class ProductShippingSelector {
  constructor() {
    this.select = document.querySelector('[data-shipping-country-select]');
    this.zoneEl = document.querySelector('[data-shipping-zone]');
    this.priceEl = document.querySelector('[data-product-price]');
    if (!this.select) return;

    // Restore accordion state after localization reload
    if (sessionStorage.getItem('shippingAccordionOpen') === '1') {
      sessionStorage.removeItem('shippingAccordionOpen');
      const acc = document.getElementById('accordion-livraison');
      if (acc) {
        const trigger = acc.querySelector('[data-accordion-trigger]');
        const body = acc.querySelector('.product-accordion__body');
        if (trigger && body) {
          acc.classList.add('is-open');
          trigger.setAttribute('aria-expanded', 'true');
          body.setAttribute('aria-hidden', 'false');
          setTimeout(() => acc.scrollIntoView({ behavior: 'smooth', block: 'nearest' }), 100);
        }
      }
    }

    // Init shipping info for current country
    this.updateZone(this.select.value);

    // On country change
    this.select.addEventListener('change', async (e) => {
      const countryCode = e.target.value;

      // 1. Update shipping zone info immediately (client-side, no reload)
      this.updateZone(countryCode);

      // 2. Update price via localization form (page reload with new currency)
      const selectedOption = this.select.options[this.select.selectedIndex];
      const selectedCurrency = selectedOption.dataset.currencyCode;

      // Get current currency from Shopify global
      const currentCurrency = (window.Shopify && window.Shopify.currency && window.Shopify.currency.active)
        ? window.Shopify.currency.active
        : null;

      if (currentCurrency && selectedCurrency !== currentCurrency) {
        // Currency differs — reload with new locale
        sessionStorage.setItem('shippingAccordionOpen', '1');
        if (this.priceEl) this.priceEl.classList.add('is-updating');
        const form = document.getElementById('ProductShippingCountryForm');
        if (form) { form.submit(); return; }
      }
    });
  }

  updateZone(countryCode) {
    if (!this.zoneEl) return;
    const info = this.getZoneInfo(countryCode);
    this.zoneEl.innerHTML = `
      <div class="product-shipping__zone-badge product-shipping__zone-badge--${info.badgeClass}">${info.badge}</div>
      <p>${info.text}</p>
    `;
  }

  getZoneInfo(code) {
    const EU = ['AT','BE','BG','HR','CY','CZ','DK','EE','FI','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE'];

    if (code === 'FR') {
      return {
        badge: 'France',
        badgeClass: 'france',
        text: 'Livraison soign&eacute;e sur rendez-vous. France m&eacute;tropolitaine uniquement. Retrait &agrave; Paris possible.'
      };
    }
    if (code === 'BE') {
      return { badge: 'Europe', badgeClass: 'europe', text: 'Exp&eacute;dition Belgique · &Agrave; partir de 35&nbsp;&euro; selon le poids et les dimensions. Contact : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>' };
    }
    if (code === 'CH') {
      return { badge: 'Europe', badgeClass: 'europe', text: 'Exp&eacute;dition Suisse · &Agrave; partir de 40&nbsp;CHF selon le poids et les dimensions. Contact : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>' };
    }
    if (code === 'GB') {
      return { badge: 'Europe', badgeClass: 'europe', text: 'Exp&eacute;dition Royaume-Uni · &Agrave; partir de 45&nbsp;&pound; selon le poids et les dimensions. Contact : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>' };
    }
    if (EU.includes(code)) {
      return { badge: 'Europe', badgeClass: 'europe', text: 'Exp&eacute;dition Europe disponible · &Agrave; partir de 35&nbsp;&euro; selon le poids et les dimensions. Contact : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>' };
    }
    if (['US', 'CA'].includes(code)) {
      return { badge: 'Am&eacute;riques', badgeClass: 'world', text: 'Exp&eacute;dition &Eacute;tats-Unis / Canada disponible. Contactez-nous pour un devis : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>' };
    }
    if (['JP', 'KR', 'CN', 'AU', 'NZ', 'SG', 'HK'].includes(code)) {
      return { badge: 'Asie-Pacifique', badgeClass: 'world', text: 'Exp&eacute;dition Asie/Pacifique disponible. Contactez-nous pour un devis : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>' };
    }
    return {
      badge: 'International',
      badgeClass: 'world',
      text: 'Exp&eacute;dition internationale disponible. Contactez-nous pour un devis personnalis&eacute; : <a href="mailto:hello@maisoncoeur.fr">hello@maisoncoeur.fr</a>'
    };
  }
}

/* --- Init --------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  new LocaleSelector();
  new MegaMenu();
  new SearchOverlay();
  new AvailabilityToggle();
  new CollectionSort();
  new ProductGallery();
  new ProductAccordions();
  new ProductShippingSelector();
  new VariantPicker();
  new CartManager();
  new MobileMenu();
  new CartPage();

  document.documentElement.classList.remove('no-js');
});
