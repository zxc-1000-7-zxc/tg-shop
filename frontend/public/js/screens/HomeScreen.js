/* Home Screen - Main Catalog */

import { api } from '../api.js';
import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { formatPrice, hapticFeedback, createElement } from '../utils/helpers.js';

class HomeScreen {
  constructor() {
    this.container = null;
    this.categories = [];
    this.products = [];
    this.currentCategoryId = null;
    this.currentPage = 1;
    this.hasMore = true;
    this.isLoading = false;
    this.categoryScrollPos = 0;
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');
    this.currentCategoryId = params.categoryId ? parseInt(params.categoryId) : null;

    // Show header
    this.updateHeader();

    // Render screen structure
    this.container.innerHTML = `
      <div class="container">
        <!-- Category Navigation -->
        <nav class="nav-categories" id="category-nav" role="tablist" aria-label="Категории товаров">
          <!-- Categories will be inserted here -->
        </nav>

        <!-- Catalog Grid -->
        <section aria-labelledby="catalog-title">
          <div class="catalog-header">
            <h2 id="catalog-title" class="catalog-title">Каталог</h2>
          </div>
          <div class="catalog-grid" id="catalog-grid" role="list">
            <!-- Products will be inserted here -->
          </div>
          <div id="load-more-container" style="display: none; padding: var(--space-md); text-align: center;">
            <button id="btn-load-more" class="btn btn-secondary">Загрузить ещё</button>
          </div>
        </section>

        <!-- Empty State -->
        <div id="empty-state" class="empty-state" style="display: none;">
          <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>
          </svg>
          <h3 class="empty-title">Товары не найдены</h3>
          <p class="empty-text">В этой категории пока нет товаров. Попробуйте другую категорию.</p>
        </div>
      </div>
    `;

    // Get elements
    this.categoryNav = this.container.querySelector('#category-nav');
    this.catalogGrid = this.container.querySelector('#catalog-grid');
    this.loadMoreContainer = this.container.querySelector('#load-more-container');
    this.btnLoadMore = this.container.querySelector('#btn-load-more');
    this.emptyState = this.container.querySelector('#empty-state');

    // Load data
    await this.loadCategories();
    await this.loadProducts(true);

    // Setup event listeners
    this.setupEventListeners();

    // Update bottom nav
    this.updateBottomNav('home');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'тест';
    btnBack.style.display = 'none';
    headerActions.innerHTML = `
      <button id="btn-search" class="btn btn-ghost btn-icon" aria-label="Поиск">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <circle cx="11" cy="11" r="8"/>
          <line x1="21" y1="21" x2="16.65" y2="16.65"/>
        </svg>
      </button>
    `;

    // Search button handler
    const btnSearch = headerActions.querySelector('#btn-search');
    btnSearch.addEventListener('click', () => {
      router.navigate('/search');
    });
  }

  updateBottomNav(activeScreen) {
    document.querySelectorAll('.nav-item').forEach(item => {
      const isActive = item.dataset.screen === activeScreen;
      item.classList.toggle('active', isActive);
      item.setAttribute('aria-selected', isActive);
    });
  }

  async loadCategories() {
    try {
      this.categories = await api.getCategories({ active_only: true });

      // Add "All" category at the beginning
      const allCategory = { id: 0, name: 'Все', slug: 'all' };
      this.categories = [allCategory, ...this.categories];

      this.renderCategories();
    } catch (error) {
      console.error('Failed to load categories:', error);
      toast.error('Не удалось загрузить категории');
    }
  }

  renderCategories() {
    this.categoryNav.innerHTML = '';

    this.categories.forEach((category, index) => {
      const isActive = (this.currentCategoryId === null && index === 0) ||
                       (this.currentCategoryId === category.id);

      const btn = createElement(`
        <button class="nav-category ${isActive ? 'active' : ''}"
                role="tab"
                aria-selected="${isActive}"
                data-category-id="${category.id}"
                data-category-slug="${category.slug}">
          ${category.name}
        </button>
      `);

      btn.addEventListener('click', () => this.selectCategory(category));
      this.categoryNav.appendChild(btn);
    });
  }

  selectCategory(category) {
    hapticFeedback('light');

    // Update active state
    this.categoryNav.querySelectorAll('.nav-category').forEach(btn => {
      const isActive = btn.dataset.categoryId == category.id;
      btn.classList.toggle('active', isActive);
      btn.setAttribute('aria-selected', isActive);
    });

    // Save scroll position
    this.categoryScrollPos = this.categoryNav.scrollLeft;

    // Update current category
    this.currentCategoryId = category.id === 0 ? null : category.id;

    // Navigate
    if (category.id === 0) {
      router.navigate('/');
    } else {
      router.navigate(`/category/${category.slug}`);
    }

    // Reload products
    this.currentPage = 1;
    this.hasMore = true;
    this.loadProducts(true);
  }

  async loadProducts(reset = false) {
    if (this.isLoading) return;
    this.isLoading = true;

    if (reset) {
      this.currentPage = 1;
      this.hasMore = true;
      this.catalogGrid.innerHTML = '';
      loading.show(this.catalogGrid, { skeleton: true, skeletonCount: 4 });
    }

    this.btnLoadMore.disabled = true;
    this.btnLoadMore.textContent = 'Загрузка...';

    try {
      const params = {
        page: this.currentPage,
        page_size: 20,
        active_only: true,
      };

      if (this.currentCategoryId) {
        params.category_id = this.currentCategoryId;
      }

      const response = await api.getProducts(params);

      if (reset) {
        this.catalogGrid.innerHTML = '';
        this.products = [];
      }

      this.products.push(...response.items);
      this.hasMore = response.page < response.total_pages;
      this.currentPage = response.page + 1;

      this.renderProducts(response.items, reset);
      this.updateLoadMoreButton();
      this.updateEmptyState();

    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error('Не удалось загрузить товары');
    } finally {
      this.isLoading = false;
      loading.hideAll();
      this.btnLoadMore.disabled = false;
      this.btnLoadMore.textContent = 'Загрузить ещё';
    }
  }

  renderProducts(products, reset = false) {
    products.forEach(product => {
      const card = this.createProductCard(product);
      this.catalogGrid.appendChild(card);
    });
  }

  createProductCard(product) {
    const card = createElement(`
      <article class="card product-card" role="listitem">
        <a href="${router.url(`/product/${product.slug}`)}" class="product-card-link" data-product-id="${product.id}">
          <div class="product-card-image-wrapper">
            ${product.image_url ? `
              <img src="${product.image_url}" alt="" class="product-card-image" loading="lazy">
            ` : `
              <div class="product-card-image" style="display: flex; align-items: center; justify-content: center; color: var(--text-muted);">
                <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                  <rect x="3" y="3" width="18" height="18" rx="2"/>
                  <circle cx="8.5" cy="8.5" r="1.5"/>
                  <path d="M21 15l-5-5L5 21"/>
                </svg>
              </div>
            `}
            ${product.is_featured ? `<span class="card-badge product-card-badge">Популярное</span>` : ''}
          </div>
          <div class="card-content product-card-content">
            <h3 class="card-title product-card-title">${product.name}</h3>
            ${product.short_description ? `<p class="card-subtitle product-card-description">${product.short_description}</p>` : ''}
            <div class="product-card-footer">
              <span class="product-card-price">${formatPrice(product.price, product.currency)}</span>
              ${product.price && product.attributes?.old_price ? `<span class="product-card-old-price">${formatPrice(product.attributes.old_price, product.currency)}</span>` : ''}
            </div>
          </div>
        </a>
      </article>
    `);

    // Add click handler for SPA navigation
    const link = card.querySelector('.product-card-link');
    link.addEventListener('click', (e) => {
      e.preventDefault();
      hapticFeedback('light');
      router.navigate(`/product/${product.slug}`);
    });

    return card;
  }

  updateLoadMoreButton() {
    if (this.hasMore && this.products.length > 0) {
      this.loadMoreContainer.style.display = 'block';
    } else {
      this.loadMoreContainer.style.display = 'none';
    }
  }

  updateEmptyState() {
    if (this.products.length === 0 && !this.isLoading) {
      this.emptyState.style.display = 'flex';
      this.catalogGrid.style.display = 'none';
      this.loadMoreContainer.style.display = 'none';
    } else {
      this.emptyState.style.display = 'none';
      this.catalogGrid.style.display = 'grid';
    }
  }

  setupEventListeners() {
    // Load more button
    this.btnLoadMore.addEventListener('click', () => {
      hapticFeedback('light');
      this.loadProducts(false);
    });

    // Infinite scroll
    let scrollTimeout;
    this.catalogGrid.addEventListener('scroll', () => {
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        const { scrollTop, scrollHeight, clientHeight } = this.catalogGrid;
        if (scrollHeight - scrollTop - clientHeight < 200 && this.hasMore && !this.isLoading) {
          this.loadProducts(false);
        }
      }, 100);
    });

    // Category nav scroll restoration
    if (this.categoryScrollPos > 0) {
      requestAnimationFrame(() => {
        this.categoryNav.scrollLeft = this.categoryScrollPos;
      });
    }
  }

  // Cleanup when navigating away
  destroy() {
    this.categoryScrollPos = this.categoryNav?.scrollLeft || 0;
  }
}

export const homeScreen = new HomeScreen();
export { HomeScreen };