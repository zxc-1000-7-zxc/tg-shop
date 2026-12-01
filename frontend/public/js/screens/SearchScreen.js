/* Search Screen */

import { api } from '../api.js';
import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { formatPrice, hapticFeedback, createElement, debounce } from '../utils/helpers.js';

class SearchScreen {
  constructor() {
    this.container = null;
    this.query = '';
    this.products = [];
    this.currentPage = 1;
    this.hasMore = true;
    this.isLoading = false;
    this.debouncedSearch = debounce(this.performSearch.bind(this), 300);
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');
    this.query = params.q || '';

    // Show header
    this.updateHeader();

    // Render screen
    this.container.innerHTML = `
      <div class="search-screen">
        <div class="search-input-wrapper">
          <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input type="search" class="search-input" id="search-input" placeholder="Поиск товаров..." value="${this.query}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" aria-label="Поиск товаров">
          ${this.query ? `<button class="btn btn-ghost btn-icon" id="btn-clear-search" aria-label="Очистить поиск">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="18" y1="6" x2="6" y2="18"/>
              <line x1="6" y1="6" x2="18" y2="18"/>
            </svg>
          </button>` : ''}
        </div>

        <div class="search-results" id="search-results" role="list">
          ${this.query ? '<div class="skeleton" style="height: 300px;"></div>' : ''}
        </div>

        <div id="search-empty" class="search-empty" style="display: none;">
          <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <circle cx="11" cy="11" r="8"/>
            <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <h3 class="empty-title">Ничего не найдено</h3>
          <p class="empty-text">Попробуйте изменить запрос или выберите другую категорию</p>
        </div>

        <div id="load-more-container" style="display: none; padding: var(--space-md); text-align: center;">
          <button id="btn-load-more" class="btn btn-secondary">Загрузить ещё</button>
        </div>
      </div>
    `;

    // Get elements
    this.searchInput = this.container.querySelector('#search-input');
    this.btnClearSearch = this.container.querySelector('#btn-clear-search');
    this.searchResults = this.container.querySelector('#search-results');
    this.searchEmpty = this.container.querySelector('#search-empty');
    this.loadMoreContainer = this.container.querySelector('#load-more-container');
    this.btnLoadMore = this.container.querySelector('#btn-load-more');

    // Focus input
    this.searchInput.focus();

    // Setup event listeners
    this.setupEventListeners();

    // Perform initial search if query exists
    if (this.query) {
      await this.performSearch();
    }

    // Update bottom nav
    this.updateBottomNav('catalog');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Поиск';
    btnBack.style.display = 'flex';
    btnBack.onclick = () => router.back();
    headerActions.innerHTML = '';
  }

  updateBottomNav(activeScreen) {
    document.querySelectorAll('.nav-item').forEach(item => {
      const isActive = item.dataset.screen === activeScreen;
      item.classList.toggle('active', isActive);
      item.setAttribute('aria-selected', isActive);
    });
  }

  setupEventListeners() {
    // Search input
    this.searchInput.addEventListener('input', (e) => {
      this.query = e.target.value.trim();
      this.btnClearSearch?.classList.toggle('hidden', !this.query);
      this.debouncedSearch();
    });

    // Clear search
    this.btnClearSearch?.addEventListener('click', () => {
      this.searchInput.value = '';
      this.query = '';
      this.btnClearSearch.classList.add('hidden');
      this.performSearch();
      this.searchInput.focus();
    });

    // Form submit
    this.searchInput.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        this.performSearch();
      }
    });

    // Load more
    this.btnLoadMore?.addEventListener('click', () => {
      hapticFeedback('light');
      this.loadMore();
    });
  }

  async performSearch() {
    if (this.isLoading) return;
    this.isLoading = true;

    this.currentPage = 1;
    this.hasMore = true;
    this.products = [];

    this.searchResults.innerHTML = '<div class="skeleton" style="height: 300px;"></div>';
    this.searchEmpty.style.display = 'none';
    this.loadMoreContainer.style.display = 'none';

    try {
      const response = await api.getProducts({
        search: this.query,
        page: 1,
        page_size: 20,
        active_only: true,
      });

      this.products = response.items;
      this.hasMore = response.page < response.total_pages;
      this.currentPage = 2;

      this.renderResults();

    } catch (error) {
      console.error('Search failed:', error);
      toast.error('Ошибка поиска');
      this.searchResults.innerHTML = '';
    } finally {
      this.isLoading = false;
    }
  }

  async loadMore() {
    if (this.isLoading || !this.hasMore) return;
    this.isLoading = true;

    this.btnLoadMore.disabled = true;
    this.btnLoadMore.textContent = 'Загрузка...';

    try {
      const response = await api.getProducts({
        search: this.query,
        page: this.currentPage,
        page_size: 20,
        active_only: true,
      });

      this.products.push(...response.items);
      this.hasMore = response.page < response.total_pages;
      this.currentPage++;

      this.renderResults(response.items.slice(-response.items.length), false);

    } catch (error) {
      console.error('Load more failed:', error);
      toast.error('Не удалось загрузить ещё');
    } finally {
      this.isLoading = false;
      this.btnLoadMore.disabled = false;
      this.btnLoadMore.textContent = 'Загрузить ещё';
    }
  }

  renderResults(newProducts = null, reset = true) {
    const products = newProducts || this.products;

    if (reset) {
      this.searchResults.innerHTML = '';
    }

    if (products.length === 0) {
      this.searchEmpty.style.display = 'block';
      this.loadMoreContainer.style.display = 'none';
      return;
    }

    this.searchEmpty.style.display = 'none';

    products.forEach(product => {
      const card = this.createProductCard(product);
      this.searchResults.appendChild(card);
    });

    this.updateLoadMoreButton();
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
            </div>
          </div>
        </a>
      </article>
    `);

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
}

export const searchScreen = new SearchScreen();
export { SearchScreen };