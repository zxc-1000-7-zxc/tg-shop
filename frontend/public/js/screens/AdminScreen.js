/* Admin Screen - Manage products and categories */

import { api } from '../api.js';
import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { modal } from '../components/Modal.js';
import { hapticFeedback, createElement, formatPrice } from '../utils/helpers.js';

class AdminScreen {
  constructor() {
    this.container = null;
    this.activeTab = 'products';
    this.products = [];
    this.categories = [];
    this.currentPage = 1;
    this.hasMore = true;
    this.isLoading = false;
    this.editMode = null; // 'create' | 'edit'
    this.editItem = null;
    this.editType = null; // 'product' | 'category'
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');

    // Show header
    this.updateHeader();

    // Show loading
    this.container.innerHTML = `
      <div class="admin-screen">
        <div class="skeleton" style="height: 200px;"></div>
      </div>
    `;

    try {
      await this.loadCategories();
      await this.loadProducts(true);
      this.renderScreen();
    } catch (error) {
      console.error('Failed to load admin data:', error);
      toast.error('Не удалось загрузить данные');
      this.renderScreen();
    }

    // Update bottom nav
    this.updateBottomNav('settings');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Админ панель';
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

  async loadCategories() {
    try {
      this.categories = await api.getCategories({ active_only: false });
    } catch (error) {
      console.error('Failed to load categories:', error);
      this.categories = [];
    }
  }

  async loadProducts(reset = false) {
    if (this.isLoading) return;
    this.isLoading = true;

    if (reset) {
      this.currentPage = 1;
      this.hasMore = true;
      this.products = [];
    }

    try {
      const response = await api.getProducts({
        page: this.currentPage,
        page_size: 50,
        active_only: false,
      });

      if (reset) {
        this.products = [];
      }
      this.products.push(...response.items);
      this.hasMore = response.page < response.total_pages;
      this.currentPage = response.page + 1;

    } catch (error) {
      console.error('Failed to load products:', error);
      toast.error('Не удалось загрузить товары');
    } finally {
      this.isLoading = false;
    }
  }

  renderScreen() {
    this.container.innerHTML = `
      <div class="admin-screen">
        <!-- Tabs -->
        <div class="admin-tabs" role="tablist">
          <button class="admin-tab ${this.activeTab === 'products' ? 'active' : ''}"
                  role="tab" aria-selected="${this.activeTab === 'products'}"
                  data-tab="products">
            Товары (<span id="products-count">${this.products.length}</span>)
          </button>
          <button class="admin-tab ${this.activeTab === 'categories' ? 'active' : ''}"
                  role="tab" aria-selected="${this.activeTab === 'categories'}"
                  data-tab="categories">
            Категории (<span id="categories-count">${this.categories.length}</span>)
          </button>
        </div>

        <!-- Toolbar -->
        <div class="admin-toolbar">
          <button id="btn-create" class="btn btn-primary">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <line x1="12" y1="5" x2="12" y2="19"/>
              <line x1="5" y1="12" x2="19" y2="12"/>
            </svg>
            ${this.activeTab === 'products' ? 'Добавить товар' : 'Добавить категорию'}
          </button>
        </div>

        <!-- Content -->
        <div class="admin-content" id="admin-content">
          ${this.activeTab === 'products' ? this.renderProductsTable() : this.renderCategoriesTable()}
        </div>

        <!-- Load More -->
        <div id="load-more-container" style="display: none; padding: var(--space-md); text-align: center;">
          <button id="btn-load-more" class="btn btn-secondary">Загрузить ещё</button>
        </div>
      </div>
    `;

    this.setupEventListeners();
    loading.hideAll();
  }

  renderProductsTable() {
    if (this.products.length === 0) {
      return `
        <div class="empty-state">
          <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="2" y="3" width="20" height="14" rx="2"/>
            <path d="M8 17h8M8 21h8"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <h3 class="empty-title">Товаров нет</h3>
          <p class="empty-text">Нажмите "Добавить товар" чтобы создать первый товар</p>
        </div>
      `;
    }

    return `
      <div class="admin-table-wrapper">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Изображение</th>
              <th>Название</th>
              <th>Категория</th>
              <th>Цена</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            ${this.products.map(product => `
              <tr data-product-id="${product.id}">
                <td>
                  ${product.image_url ? `
                    <img src="${product.image_url}" alt="" class="admin-table-image">
                  ` : `
                    <div class="admin-table-image placeholder">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <rect x="3" y="3" width="18" height="18" rx="2"/>
                        <circle cx="8.5" cy="8.5" r="1.5"/>
                        <path d="M21 15l-5-5L5 21"/>
                      </svg>
                    </div>
                  `}
                </td>
                <td>
                  <div class="admin-item-name">${product.name}</div>
                  <div class="admin-item-slug">${product.slug}</div>
                </td>
                <td>
                  ${product.category ? product.category.name : '—'}
                </td>
                <td class="admin-price">${formatPrice(product.price, product.currency)}</td>
                <td>
                  <span class="admin-status ${product.is_active ? 'active' : 'inactive'}">
                    ${product.is_active ? 'Активен' : 'Скрыт'}
                  </span>
                </td>
                <td>
                  <div class="admin-actions">
                    <button class="btn btn-ghost btn-sm btn-edit" data-action="edit" aria-label="Редактировать">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                    </button>
                    <button class="btn btn-ghost btn-sm btn-delete" data-action="delete" aria-label="Удалить">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  renderCategoriesTable() {
    if (this.categories.length === 0) {
      return `
        <div class="empty-state">
          <svg class="empty-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <rect x="2" y="3" width="20" height="14" rx="2"/>
            <path d="M8 17h8M8 21h8"/>
            <line x1="12" y1="8" x2="12" y2="12"/>
            <line x1="12" y1="16" x2="12.01" y2="16"/>
          </svg>
          <h3 class="empty-title">Категорий нет</h3>
          <p class="empty-text">Нажмите "Добавить категорию" чтобы создать первую категорию</p>
        </div>
      `;
    }

    return `
      <div class="admin-table-wrapper">
        <table class="admin-table">
          <thead>
            <tr>
              <th>Изображение</th>
              <th>Название</th>
              <th>Slug</th>
              <th>Порядок</th>
              <th>Статус</th>
              <th>Действия</th>
            </tr>
          </thead>
          <tbody>
            ${this.categories.map(category => `
              <tr data-category-id="${category.id}">
                <td>
                  ${category.image_url ? `
                    <img src="${category.image_url}" alt="" class="admin-table-image">
                  ` : `
                    <div class="admin-table-image placeholder">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
                        <rect x="2" y="3" width="20" height="14" rx="2"/>
                        <path d="M8 17h8M8 21h8"/>
                      </svg>
                    </div>
                  `}
                </td>
                <td>
                  <div class="admin-item-name">${category.name}</div>
                </td>
                <td>${category.slug}</td>
                <td>${category.sort_order}</td>
                <td>
                  <span class="admin-status ${category.is_active ? 'active' : 'inactive'}">
                    ${category.is_active ? 'Активна' : 'Скрыта'}
                  </span>
                </td>
                <td>
                  <div class="admin-actions">
                    <button class="btn btn-ghost btn-sm btn-edit" data-action="edit" aria-label="Редактировать">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
                        <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
                      </svg>
                    </button>
                    <button class="btn btn-ghost btn-sm btn-delete" data-action="delete" aria-label="Удалить">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polyline points="3 6 5 6 21 6"/>
                        <path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                      </svg>
                    </button>
                  </div>
                </td>
              </tr>
            `).join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  setupEventListeners() {
    // Tab switching
    this.container.querySelectorAll('.admin-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        hapticFeedback('light');
        this.activeTab = tab.dataset.tab;
        this.currentPage = 1;
        this.hasMore = true;
        if (this.activeTab === 'products') {
          this.loadProducts(true).then(() => this.renderScreen());
        } else {
          this.loadCategories().then(() => this.renderScreen());
        }
      });
    });

    // Create button
    this.container.querySelector('#btn-create')?.addEventListener('click', () => {
      hapticFeedback('light');
      this.openForm();
    });

    // Edit buttons
    this.container.querySelectorAll('.btn-edit').forEach(btn => {
      btn.addEventListener('click', (e) => {
        hapticFeedback('light');
        const row = e.target.closest('tr');
        const id = this.activeTab === 'products'
          ? parseInt(row.dataset.productId)
          : parseInt(row.dataset.categoryId);
        this.openForm(id);
      });
    });

    // Delete buttons
    this.container.querySelectorAll('.btn-delete').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        hapticFeedback('light');
        const row = e.target.closest('tr');
        const id = this.activeTab === 'products'
          ? parseInt(row.dataset.productId)
          : parseInt(row.dataset.categoryId);

        const confirmed = confirm(`Удалить ${this.activeTab === 'products' ? 'товар' : 'категорию'}? Это действие нельзя отменить.`);
        if (!confirmed) return;

        try {
          if (this.activeTab === 'products') {
            await api.request(`/admin/products/${id}`, { method: 'DELETE' });
            toast.success('Товар удалён');
            this.loadProducts(true).then(() => this.renderScreen());
          } else {
            await api.request(`/admin/categories/${id}`, { method: 'DELETE' });
            toast.success('Категория удалена');
            this.loadCategories().then(() => this.renderScreen());
          }
        } catch (error) {
          console.error('Delete failed:', error);
          toast.error('Не удалось удалить');
        }
      });
    });

    // Load more
    this.container.querySelector('#btn-load-more')?.addEventListener('click', () => {
      if (this.activeTab === 'products') {
        this.loadProducts(false).then(() => this.renderScreen());
      }
    });
  }

  openForm(id = null) {
    this.editMode = id ? 'edit' : 'create';
    this.editItem = id;

    if (this.activeTab === 'products') {
      this.openProductForm(id);
    } else {
      this.openCategoryForm(id);
    }
  }

  openProductForm(id = null) {
    const product = id ? this.products.find(p => p.id === id) : null;
    const isEdit = !!product;

    const categoryOptions = this.categories.map(c => `
      <option value="${c.id}" ${product?.category_id === c.id ? 'selected' : ''}>${c.name}</option>
    `).join('');

    modal.open({
      title: isEdit ? 'Редактировать товар' : 'Новый товар',
      content: `
        <form id="admin-product-form" style="display: flex; flex-direction: column; gap: var(--space-md);">
          <div class="form-group">
            <label class="form-label" for="admin-product-name">Название *</label>
            <input type="text" class="form-input" id="admin-product-name" name="name" required
                   value="${product?.name || ''}" placeholder="Введите название">
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-slug">Slug *</label>
            <input type="text" class="form-input" id="admin-product-slug" name="slug" required
                   value="${product?.slug || ''}" placeholder="product-slug">
            <span class="form-hint">Уникальный идентификатор для URL (латиница, цифры, дефисы)</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-category">Категория *</label>
            <select class="form-input" id="admin-product-category" name="category_id" required>
              <option value="">Выберите категорию</option>
              ${categoryOptions}
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-price">Цена (в гривнах/злотых) *</label>
            <input type="number" class="form-input" id="admin-product-price" name="price" required
                   value="${product?.price ? product.price / 100 : ''}" placeholder="100.00" step="0.01" min="0">
            <span class="form-hint">Цена в основных единицах (например, 100.50 = 100 грн 50 коп)</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-currency">Валюта</label>
            <select class="form-input" id="admin-product-currency" name="currency">
              <option value="PLN" ${product?.currency === 'PLN' || !product ? 'selected' : ''}>PLN (злотый)</option>
              <option value="EUR" ${product?.currency === 'EUR' ? 'selected' : ''}>EUR (евро)</option>
              <option value="USD" ${product?.currency === 'USD' ? 'selected' : ''}>USD (доллар)</option>
            </select>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-stock">Количество на складе</label>
            <input type="number" class="form-input" id="admin-product-stock" name="stock_quantity"
                   value="${product?.stock_quantity || 0}" min="0">
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-image">Изображение (URL)</label>
            <input type="url" class="form-input" id="admin-product-image" name="image_url"
                   value="${product?.image_url || ''}" placeholder="https://example.com/image.jpg">
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-short-desc">Краткое описание</label>
            <textarea class="form-input" id="admin-product-short-desc" name="short_description" rows="2"
                      placeholder="Краткое описание для карточки товара">${product?.short_description || ''}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-product-desc">Полное описание</label>
            <textarea class="form-input" id="admin-product-desc" name="description" rows="4"
                      placeholder="Подробное описание товара">${product?.description || ''}</textarea>
          </div>

          <div class="form-group">
            <label class="checkbox-wrapper">
              <input type="checkbox" class="checkbox-input" id="admin-product-active" name="is_active"
                     ${product?.is_active !== false ? 'checked' : ''}>
              <span class="checkbox-box"></span>
              <span class="checkbox-label">Активен (виден в каталоге)</span>
            </label>
          </div>

          <div class="form-group">
            <label class="checkbox-wrapper">
              <input type="checkbox" class="checkbox-input" id="admin-product-featured" name="is_featured"
                     ${product?.is_featured ? 'checked' : ''}>
              <span class="checkbox-box"></span>
              <span class="checkbox-label">Рекомендуемый (показывать на главной)</span>
            </label>
          </div>

          <div style="display: flex; gap: var(--space-md); justify-content: flex-end; margin-top: var(--space-lg);">
            <button type="button" class="btn btn-secondary" onclick="modal.close()">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить' : 'Создать'}</button>
          </div>
        </form>
      `,
    });

    // Form submit
    const form = document.getElementById('admin-product-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      hapticFeedback('light');

      const formData = new FormData(form);
      const data = {
        name: formData.get('name'),
        slug: formData.get('slug'),
        category_id: parseInt(formData.get('category_id')),
        price: Math.round(parseFloat(formData.get('price')) * 100), // Convert to kopecks/groszy
        currency: formData.get('currency'),
        stock_quantity: parseInt(formData.get('stock_quantity') || '0'),
        image_url: formData.get('image_url') || null,
        short_description: formData.get('short_description') || null,
        description: formData.get('description') || null,
        is_active: formData.get('is_active') === 'on',
        is_featured: formData.get('is_featured') === 'on',
      };

      try {
        if (isEdit) {
          await api.request(`/admin/products/${id}`, { method: 'PATCH', body: data });
          toast.success('Товар обновлён');
        } else {
          await api.request('/admin/products', { method: 'POST', body: data });
          toast.success('Товар создан');
        }
        modal.close();
        this.loadProducts(true).then(() => this.renderScreen());
      } catch (error) {
        console.error('Save product failed:', error);
        toast.error('Не удалось сохранить товар');
      }
    });
  }

  openCategoryForm(id = null) {
    const category = id ? this.categories.find(c => c.id === id) : null;
    const isEdit = !!category;

    modal.open({
      title: isEdit ? 'Редактировать категорию' : 'Новая категория',
      content: `
        <form id="admin-category-form" style="display: flex; flex-direction: column; gap: var(--space-md);">
          <div class="form-group">
            <label class="form-label" for="admin-category-name">Название *</label>
            <input type="text" class="form-input" id="admin-category-name" name="name" required
                   value="${category?.name || ''}" placeholder="Введите название">
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-category-slug">Slug *</label>
            <input type="text" class="form-input" id="admin-category-slug" name="slug" required
                   value="${category?.slug || ''}" placeholder="category-slug">
            <span class="form-hint">Уникальный идентификатор для URL (латиница, цифры, дефисы)</span>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-category-desc">Описание</label>
            <textarea class="form-input" id="admin-category-desc" name="description" rows="3"
                      placeholder="Описание категории (опционально)">${category?.description || ''}</textarea>
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-category-image">Изображение (URL)</label>
            <input type="url" class="form-input" id="admin-category-image" name="image_url"
                   value="${category?.image_url || ''}" placeholder="https://example.com/image.jpg">
          </div>

          <div class="form-group">
            <label class="form-label" for="admin-category-order">Порядок сортировки</label>
            <input type="number" class="form-input" id="admin-category-order" name="sort_order"
                   value="${category?.sort_order || 0}" min="0">
          </div>

          <div class="form-group">
            <label class="checkbox-wrapper">
              <input type="checkbox" class="checkbox-input" id="admin-category-active" name="is_active"
                     ${category?.is_active !== false ? 'checked' : ''}>
              <span class="checkbox-box"></span>
              <span class="checkbox-label">Активна (видна в каталоге)</span>
            </label>
          </div>

          <div style="display: flex; gap: var(--space-md); justify-content: flex-end; margin-top: var(--space-lg);">
            <button type="button" class="btn btn-secondary" onclick="modal.close()">Отмена</button>
            <button type="submit" class="btn btn-primary">${isEdit ? 'Сохранить' : 'Создать'}</button>
          </div>
        </form>
      `,
    });

    // Form submit
    const form = document.getElementById('admin-category-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      hapticFeedback('light');

      const formData = new FormData(form);
      const data = {
        name: formData.get('name'),
        slug: formData.get('slug'),
        description: formData.get('description') || null,
        image_url: formData.get('image_url') || null,
        sort_order: parseInt(formData.get('sort_order') || '0'),
        is_active: formData.get('is_active') === 'on',
      };

      try {
        if (isEdit) {
          await api.request(`/admin/categories/${id}`, { method: 'PATCH', body: data });
          toast.success('Категория обновлена');
        } else {
          await api.request('/admin/categories', { method: 'POST', body: data });
          toast.success('Категория создана');
        }
        modal.close();
        this.loadCategories().then(() => this.renderScreen());
      } catch (error) {
        console.error('Save category failed:', error);
        toast.error('Не удалось сохранить категорию');
      }
    });
  }
}

export const adminScreen = new AdminScreen();
export { AdminScreen };