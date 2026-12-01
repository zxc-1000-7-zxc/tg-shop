/* Category Screen - Products filtered by category */

import { api } from '../api.js';
import { router } from '../router.js';
import { homeScreen } from './HomeScreen.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { formatPrice, hapticFeedback, createElement } from '../utils/helpers.js';

class CategoryScreen {
  constructor() {
    this.container = null;
    this.category = null;
    this.products = [];
    this.currentPage = 1;
    this.hasMore = true;
    this.isLoading = false;
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');
    const slug = params.slug;

    // Show header
    this.updateHeader();

    // Show loading
    this.container.innerHTML = `
      <div class="category-screen">
        <div class="skeleton" style="height: 300px;"></div>
      </div>
    `;

    try {
      this.category = await api.getCategoryBySlug(slug);
      if (!this.category) {
        throw new Error('Category not found');
      }

      // Render with home screen's category navigation
      await homeScreen.render({ categoryId: this.category.id });

      // Replace catalog title with category name
      const catalogTitle = document.getElementById('catalog-title');
      if (catalogTitle) {
        catalogTitle.textContent = this.category.name;
      }

      // Add category header
      const catalogHeader = document.querySelector('.catalog-header');
      if (catalogHeader) {
        catalogHeader.insertAdjacentHTML('afterbegin', `
          <div class="category-header">
            <h2 class="category-title">${this.category.name}</h2>
            ${this.category.description ? `<p style="font-size: var(--font-size-sm); color: var(--text-secondary); margin-top: var(--space-xs);">${this.category.description}</p>` : ''}
          </div>
        `);
      }

    } catch (error) {
      console.error('Failed to load category:', error);
      this.renderError();
    }
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Категория';
    btnBack.style.display = 'flex';
    btnBack.onclick = () => router.back();
    headerActions.innerHTML = '';
  }

  renderError() {
    this.container.innerHTML = `
      <div class="empty-state">
        <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
          <rect x="2" y="3" width="20" height="14" rx="2"/>
          <path d="M8 17h8M8 21h8"/>
          <line x1="12" y1="8" x2="12" y2="12"/>
          <line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <h3 class="empty-title">Категория не найдена</h3>
        <p class="empty-text">Возможно, категория была удалена или недоступна.</p>
        <button class="btn btn-primary" style="margin-top: var(--space-lg);" onclick="router.navigate('/')">
          Вернуться в каталог
        </button>
      </div>
    `;
    loading.hideAll();
  }
}

export const categoryScreen = new CategoryScreen();
export { CategoryScreen };