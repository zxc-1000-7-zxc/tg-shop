/* Product Detail Screen */

import { api } from '../api.js';
import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { formatPrice, hapticFeedback, createElement } from '../utils/helpers.js';

class ProductScreen {
  constructor() {
    this.container = null;
    this.product = null;
    this.currentImageIndex = 0;
    this.galleryImages = [];
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');
    const slug = params.slug;

    // Show header with back button
    this.updateHeader();

    // Show loading skeleton
    this.container.innerHTML = `
      <div class="product-detail">
        <div class="product-gallery skeleton" style="aspect-ratio: 1/1;"></div>
        <div class="product-info">
          <div class="skeleton skeleton-title" style="height: 12px; width: 60px; border-radius: var(--radius-sm); margin-bottom: var(--space-xs);"></div>
          <div class="skeleton skeleton-title" style="height: 28px; width: 80%; border-radius: var(--radius-sm); margin-bottom: var(--space-md);"></div>
          <div class="skeleton skeleton-text" style="height: 32px; width: 100%; border-radius: var(--radius-sm); margin-bottom: var(--space-lg);"></div>
          <div class="skeleton skeleton-text" style="height: 16px; width: 100%; border-radius: var(--radius-sm); margin-bottom: var(--space-xs);"></div>
          <div class="skeleton skeleton-text" style="height: 16px; width: 60%; border-radius: var(--radius-sm); margin-bottom: var(--space-lg);"></div>
          <div class="skeleton" style="height: 100px; border-radius: var(--radius-lg); border: 1px solid var(--border-color);"></div>
        </div>
        <div class="product-actions skeleton" style="height: 56px;"></div>
      </div>
    `;

    try {
      this.product = await api.getProductBySlug(slug);
      this.galleryImages = this.product.gallery_images || [];
      if (this.product.image_url && !this.galleryImages.includes(this.product.image_url)) {
        this.galleryImages.unshift(this.product.image_url);
      }

      this.renderProduct();
    } catch (error) {
      console.error('Failed to load product:', error);
      this.renderError();
    }

    // Update bottom nav
    this.updateBottomNav('catalog');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Товар';
    btnBack.style.display = 'flex';
    btnBack.onclick = () => router.back();

    headerActions.innerHTML = `
      <button id="btn-share" class="btn btn-ghost btn-icon" aria-label="Поделиться">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="18" cy="5" r="3"/>
          <circle cx="6" cy="12" r="3"/>
          <circle cx="18" cy="19" r="3"/>
          <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
          <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
        </svg>
      </button>
    `;
  }

  updateBottomNav(activeScreen) {
    document.querySelectorAll('.nav-item').forEach(item => {
      const isActive = item.dataset.screen === activeScreen;
      item.classList.toggle('active', isActive);
      item.setAttribute('aria-selected', isActive);
    });
  }

  renderProduct() {
    if (!this.product) return;

    this.container.innerHTML = `
      <div class="product-detail">
        <!-- Gallery -->
        <div class="product-gallery" id="product-gallery">
          <img id="gallery-main-image" src="${this.product.image_url || ''}" alt="${this.product.name}" class="product-gallery-image">
          ${this.galleryImages.length > 1 ? `
            <div class="product-gallery-nav" id="gallery-nav" role="tablist" aria-label="Фотографии товара">
              ${this.galleryImages.map((_, i) => `
                <button class="product-gallery-dot ${i === 0 ? 'active' : ''}"
                        role="tab"
                        aria-selected="${i === 0}"
                        aria-label="Фото ${i + 1}"
                        data-index="${i}"></button>
              `).join('')}
            </div>
          ` : ''}
        </div>

        <!-- Info -->
        <div class="product-info">
          ${this.product.category ? `<p class="product-category">${this.product.category.name}</p>` : ''}
          <h1 class="product-title">${this.product.name}</h1>

          <div class="product-price-block">
            <span class="product-price">${formatPrice(this.product.price, this.product.currency)}</span>
            ${this.product.attributes?.old_price ? `<span class="product-old-price">${formatPrice(this.product.attributes.old_price, this.product.currency)}</span>` : ''}
          </div>

          ${this.product.description ? `<p class="product-description">${this.product.description}</p>` : ''}

          ${this.renderAttributes()}

          ${this.product.stock_quantity !== undefined ? `
            <p class="product-stock" style="font-size: var(--font-size-sm); color: ${this.product.stock_quantity > 0 ? 'var(--success-color)' : 'var(--error-color)'};">
              ${this.product.stock_quantity > 0 ? `В наличии: ${this.product.stock_quantity} шт.` : 'Нет в наличии'}
            </p>
          ` : ''}
        </div>

        <!-- Actions -->
        <div class="product-actions">
          <button id="btn-add-to-cart" class="btn btn-primary btn-lg" ${this.product.stock_quantity === 0 ? 'disabled' : ''}>
            ${this.product.stock_quantity === 0 ? 'Нет в наличии' : 'В корзину'}
          </button>
          <button id="btn-buy-now" class="btn btn-secondary btn-lg" ${this.product.stock_quantity === 0 ? 'disabled' : ''}>
            Купить сейчас
          </button>
        </div>
      </div>
    `;

    this.setupEventListeners();
    loading.hideAll();
  }

  renderAttributes() {
    if (!this.product.attributes || Object.keys(this.product.attributes).length === 0) {
      return '';
    }

    const attrs = Object.entries(this.product.attributes)
      .filter(([key]) => key !== 'old_price')
      .slice(0, 6);

    if (attrs.length === 0) return '';

    return `
      <div class="product-attributes" role="list" aria-label="Характеристики товара">
        ${attrs.map(([key, value]) => `
          <div class="attribute-item" role="listitem">
            <span class="attribute-label">${this.formatAttributeKey(key)}</span>
            <span class="attribute-value">${value}</span>
          </div>
        `).join('')}
      </div>
    `;
  }

  formatAttributeKey(key) {
    return key
      .replace(/_/g, ' ')
      .replace(/\b\w/g, c => c.toUpperCase());
  }

  renderError() {
    this.container.innerHTML = `
      <div class="empty-state">
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <circle cx="12" cy="12" r="10"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <h3 class="empty-title">Товар не найден</h3>
        <p class="empty-text">Возможно, товар был удалён или недоступен.</p>
        <button class="btn btn-primary" style="margin-top: var(--space-lg);" onclick="router.navigate('/')">
          Вернуться в каталог
        </button>
      </div>
    `;
    loading.hideAll();
  }

  setupEventListeners() {
    // Gallery navigation
    const galleryNav = this.container.querySelector('#gallery-nav');
    const mainImage = this.container.querySelector('#gallery-main-image');

    if (galleryNav) {
      galleryNav.addEventListener('click', (e) => {
        const dot = e.target.closest('.product-gallery-dot');
        if (dot) {
          const index = parseInt(dot.dataset.index);
          this.switchImage(index);
        }
      });
    }

    // Swipe for gallery
    let touchStartX = 0;
    const gallery = this.container.querySelector('#product-gallery');

    gallery?.addEventListener('touchstart', (e) => {
      touchStartX = e.touches[0].clientX;
    }, { passive: true });

    gallery?.addEventListener('touchend', (e) => {
      const touchEndX = e.changedTouches[0].clientX;
      const diff = touchStartX - touchEndX;

      if (Math.abs(diff) > 50) {
        if (diff > 0) {
          this.nextImage();
        } else {
          this.prevImage();
        }
      }
    }, { passive: true });

    // Add to cart
    const btnAddToCart = this.container.querySelector('#btn-add-to-cart');
    btnAddToCart?.addEventListener('click', () => {
      hapticFeedback('medium');
      toast.success('Товар добавлен в корзину');
      // TODO: Implement cart logic
    });

    // Buy now
    const btnBuyNow = this.container.querySelector('#btn-buy-now');
    btnBuyNow?.addEventListener('click', () => {
      hapticFeedback('medium');
      toast.info('Переход к оформлению заказа...');
      // TODO: Implement checkout
    });

    // Share button
    const btnShare = document.getElementById('btn-share');
    btnShare?.addEventListener('click', () => this.shareProduct());
  }

  switchImage(index) {
    if (index < 0 || index >= this.galleryImages.length) return;

    this.currentImageIndex = index;
    const mainImage = this.container.querySelector('#gallery-main-image');
    const dots = this.container.querySelectorAll('.product-gallery-dot');

    if (mainImage) {
      mainImage.style.opacity = '0';
      setTimeout(() => {
        mainImage.src = this.galleryImages[index];
        mainImage.style.opacity = '1';
      }, 150);
    }

    dots.forEach((dot, i) => {
      dot.classList.toggle('active', i === index);
      dot.setAttribute('aria-selected', i === index);
    });
  }

  nextImage() {
    const nextIndex = (this.currentImageIndex + 1) % this.galleryImages.length;
    this.switchImage(nextIndex);
  }

  prevImage() {
    const prevIndex = (this.currentImageIndex - 1 + this.galleryImages.length) % this.galleryImages.length;
    this.switchImage(prevIndex);
  }

  async shareProduct() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: this.product.name,
          text: `${this.product.name} - ${formatPrice(this.product.price, this.product.currency)}`,
          url: window.location.href,
        });
      } catch (error) {
        if (error.name !== 'AbortError') {
          console.error('Share failed:', error);
        }
      }
    } else {
      // Fallback: copy link
      await navigator.clipboard.writeText(window.location.href);
      toast.success('Ссылка скопирована в буфер обмена');
    }
  }
}

export const productScreen = new ProductScreen();
export { ProductScreen };