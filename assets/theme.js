/* ============================================================
   MAISON COEUR — Theme JS
   ============================================================ */

'use strict';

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

    let visible = 0;

    this.cards.forEach(card => {
      const available = card.dataset.productAvailable === 'true';
      if (this.isActive && !available) {
        card.setAttribute('data-hide-unavailable', '');
      } else {
        card.removeAttribute('data-hide-unavailable');
        visible++;
      }
    });

    if (this.countEl) {
      if (this.isActive) {
        const availableCount = Array.from(this.cards)
          .filter(c => c.dataset.productAvailable === 'true').length;
        this.countEl.textContent = availableCount;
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

    // Touch/swipe on mobile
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

    // Update price
    const priceEl = document.querySelector('[data-product-price] .product-details__price-value');
    if (priceEl) {
      priceEl.textContent = this.formatMoney(variant.price);
    }

    // Update availability text
    const availEl = document.getElementById('ProductAvailability');
    if (availEl) {
      if (variant.available) {
        availEl.innerHTML = `
          <span class="product-details__available">
            <span class="product-details__available-dot"></span>
            Disponible immédiatement
          </span>`;
      } else {
        availEl.innerHTML = `<span class="product-details__unavailable">Pièce vendue</span>`;
      }
    }

    // Update add to cart button
    const addBtn = document.querySelector('[data-add-to-cart]');
    if (addBtn) {
      addBtn.disabled = !variant.available;
      addBtn.textContent = variant.available ? 'Ajouter au panier' : 'Pièce vendue';
    }

    // Update hidden variant id inputs
    document.querySelectorAll('[data-variant-id], [data-variant-id-add]').forEach(el => {
      el.value = variant.id;
    });

    // Update URL without reload
    const url = new URL(window.location.href);
    url.searchParams.set('variant', variant.id);
    window.history.replaceState({}, '', url.toString());
  }

  formatMoney(cents) {
    const amount = (cents / 100).toFixed(2).replace('.', ',');
    return `${amount} €`;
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

    // Add to cart forms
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

      // Update count badges
      this.cartCountEls.forEach(el => {
        el.textContent = cart.item_count;
        el.style.display = cart.item_count > 0 ? '' : 'none';
      });

      // Update body data attr for CSS
      document.body.dataset.cartCount = cart.item_count;

      // Update subtotal
      if (this.subtotalEl) {
        this.subtotalEl.textContent = this.formatMoney(cart.total_price);
      }

      // Render items
      if (this.itemsContainer) {
        if (cart.item_count === 0) {
          this.itemsContainer.innerHTML = '<p style="font-size:0.78rem;color:#C4B8A4;letter-spacing:0.04em;padding:16px 0;">Votre panier est vide.</p>';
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
      ? `<img src="${item.image.replace(/(\.\w+)$/, '_100x125$1')}" alt="${this.escapeHtml(item.product_title)}" style="width:70px;height:88px;object-fit:cover;background:#EBE5D9;" loading="lazy">`
      : '';

    const variantTitle = item.variant_title && item.variant_title !== 'Default Title'
      ? `<p style="font-size:0.68rem;color:#C4B8A4;margin-top:3px;">${this.escapeHtml(item.variant_title)}</p>`
      : '';

    return `
      <div style="display:grid;grid-template-columns:70px 1fr;gap:14px;padding:16px 0;border-bottom:1px solid rgba(26,24,20,0.08);">
        <a href="${item.url}">${img}</a>
        <div style="display:flex;flex-direction:column;justify-content:space-between;">
          <div>
            <a href="${item.url}" style="font-size:0.72rem;font-weight:300;letter-spacing:0.06em;text-transform:uppercase;color:#1A1814;">${this.escapeHtml(item.product_title)}</a>
            ${variantTitle}
          </div>
          <div style="display:flex;justify-content:space-between;align-items:center;">
            <span style="font-size:0.75rem;font-weight:300;color:#1A1814;">${this.formatMoney(item.final_line_price)}</span>
            <button data-remove-item data-item-key="${item.key}" style="font-size:0.62rem;font-weight:300;letter-spacing:0.1em;text-transform:uppercase;color:#C4B8A4;text-decoration:underline;text-underline-offset:3px;">Retirer</button>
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

/* --- Init --------------------------------------------------- */

document.addEventListener('DOMContentLoaded', () => {
  new AvailabilityToggle();
  new CollectionSort();
  new ProductGallery();
  new VariantPicker();
  new CartManager();
  new MobileMenu();
  new CartPage();
});
