/* Settings Screen */

import { api } from '../api.js';
import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { hapticFeedback, createElement, storage } from '../utils/helpers.js';

class SettingsScreen {
  constructor() {
    this.container = null;
    this.settings = null;
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');

    // Show header
    this.updateHeader();

    // Show loading
    this.container.innerHTML = `
      <div class="settings-screen">
        <div class="settings-list skeleton" style="height: 200px;"></div>
      </div>
    `;

    try {
      this.settings = await api.getSettings();
      this.renderSettings();
    } catch (error) {
      console.error('Failed to load settings:', error);
      toast.error('Не удалось загрузить настройки');
      this.renderSettings(); // Render with defaults
    }

    // Update bottom nav
    this.updateBottomNav('settings');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Настройки';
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

  renderSettings() {
    const defaults = {
      notifications_enabled: true,
      marketing_notifications: false,
      order_notifications: true,
      theme: 'dark',
      language: 'ru',
      currency: 'PLN',
      show_profile: true,
      analytics_consent: false,
    };

    const s = this.settings || defaults;

    this.container.innerHTML = `
      <div class="settings-screen">
        <!-- Notifications -->
        <section class="settings-section">
          <h3 class="settings-section-title">Уведомления</h3>
          <div class="settings-list">
            ${this.createSwitchItem({
              id: 'notifications_enabled',
              title: 'Push-уведомления',
              description: 'Получать уведомления о новых товарах и акциях',
              checked: s.notifications_enabled,
            })}
            ${this.createSwitchItem({
              id: 'marketing_notifications',
              title: 'Маркетинговые рассылки',
              description: 'Новости, акции и специальные предложения',
              checked: s.marketing_notifications,
            })}
            ${this.createSwitchItem({
              id: 'order_notifications',
              title: 'Уведомления о заказах',
              description: 'Статусы заказов, доставка, оплата',
              checked: s.order_notifications,
            })}
          </div>
        </section>

        <!-- Appearance -->
        <section class="settings-section">
          <h3 class="settings-section-title">Внешний вид</h3>
          <div class="settings-list">
            ${this.createSelectItem({
              id: 'theme',
              title: 'Тема',
              description: 'Выберите цветовую схему приложения',
              value: s.theme,
              options: [
                { value: 'dark', label: 'Тёмная' },
                { value: 'light', label: 'Светлая' },
                { value: 'system', label: 'По системе' },
              ],
            })}
          </div>
        </section>

        <!-- Regional -->
        <section class="settings-section">
          <h3 class="settings-section-title">Региональные настройки</h3>
          <div class="settings-list">
            ${this.createSelectItem({
              id: 'language',
              title: 'Язык',
              description: 'Язык интерфейса',
              value: s.language,
              options: [
                { value: 'ru', label: 'Русский' },
                { value: 'uk', label: 'Українська' },
                { value: 'pl', label: 'Polski' },
                { value: 'en', label: 'English' },
              ],
            })}
            ${this.createSelectItem({
              id: 'currency',
              title: 'Валюта',
              description: 'Валюта для отображения цен',
              value: s.currency,
              options: [
                { value: 'PLN', label: 'Злотый (zł)' },
                { value: 'EUR', label: 'Евро (€)' },
                { value: 'USD', label: 'Доллар ($)' },
              ],
            })}
          </div>
        </section>

        <!-- Privacy -->
        <section class="settings-section">
          <h3 class="settings-section-title">Приватность</h3>
          <div class="settings-list">
            ${this.createSwitchItem({
              id: 'show_profile',
              title: 'Показывать профиль',
              description: 'Разрешить другим пользователям видеть ваш профиль',
              checked: s.show_profile,
            })}
            ${this.createSwitchItem({
              id: 'analytics_consent',
              title: 'Аналитика использования',
              description: 'Анонимные данные для улучшения приложения',
              checked: s.analytics_consent,
            })}
          </div>
        </section>

        <!-- About -->
        <section class="settings-section">
          <h3 class="settings-section-title">О приложении</h3>
          <div class="settings-list">
            ${this.createNavigationItem({
              id: 'about',
              title: 'О приложении',
              description: 'Версия 1.0.0',
            })}
            ${this.createNavigationItem({
              id: 'privacy',
              title: 'Политика конфиденциальности',
              description: 'Как мы используем ваши данные',
            })}
            ${this.createNavigationItem({
              id: 'terms',
              title: 'Условия использования',
              description: 'Правила пользования сервисом',
            })}
          </div>
        </section>

        <!-- Danger Zone -->
        <section class="settings-section">
          <div class="settings-list">
            ${this.createNavigationItem({
              id: 'logout',
              title: 'Выйти из аккаунта',
              description: 'Вам придётся войти снова',
              variant: 'danger',
            })}
          </div>
        </section>

        <!-- Admin Panel (only for admins) -->
        <section class="settings-section" id="admin-section" style="display: none;">
          <h3 class="settings-section-title">Администрирование</h3>
          <div class="settings-list">
            ${this.createNavigationItem({
              id: 'admin-panel',
              title: 'Админ панель',
              description: 'Управление товарами и категориями',
              variant: 'default',
            })}
          </div>
        </section>
      </div>
    `;

    this.setupEventListeners();
    this.checkAdminAccess();
    loading.hideAll();
  }

  checkAdminAccess() {
    const adminSection = this.container.querySelector('#admin-section');
    if (!adminSection) return;

    // Check if user is admin from stored data
    const isAdmin = storage.get('is_admin') === true;

    // Also check from current user data if available
    const currentUser = storage.get('current_user');
    if (currentUser?.is_admin) {
      adminSection.style.display = 'block';
      return;
    }

    // Check hardcoded admin IDs
    const adminIds = storage.get('admin_telegram_ids') || [];
    if (currentUser && adminIds.includes(currentUser.id)) {
      adminSection.style.display = 'block';
    }
  }

  createSwitchItem({ id, title, description, checked }) {
    return `
      <div class="settings-item" data-setting-id="${id}">
        <div class="settings-item-content">
          <div class="settings-item-title">${title}</div>
          <div class="settings-item-description">${description}</div>
        </div>
        <label class="switch settings-item-control">
          <input type="checkbox" class="switch-input" ${checked ? 'checked' : ''} data-setting="${id}">
          <span class="switch-track"></span>
          <span class="switch-thumb"></span>
        </label>
      </div>
    `;
  }

  createSelectItem({ id, title, description, value, options }) {
    return `
      <div class="settings-item" data-setting-id="${id}">
        <div class="settings-item-content">
          <div class="settings-item-title">${title}</div>
          <div class="settings-item-description">${description}</div>
        </div>
        <select class="form-input" style="width: auto; min-width: 140px; padding-right: 32px;" data-setting="${id}">
          ${options.map(opt => `
            <option value="${opt.value}" ${opt.value === value ? 'selected' : ''}>${opt.label}</option>
          `).join('')}
        </select>
        <svg class="settings-item-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </div>
    `;
  }

  createNavigationItem({ id, title, description, variant = 'default' }) {
    const titleClass = variant === 'danger' ? 'style="color: var(--error-color);"' : '';
    return `
      <button class="settings-item" data-action="${id}" ${titleClass}>
        <div class="settings-item-content">
          <div class="settings-item-title" ${titleClass}>${title}</div>
          <div class="settings-item-description">${description}</div>
        </div>
        <svg class="settings-item-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
    `;
  }

  setupEventListeners() {
    // Switch toggles
    this.container.querySelectorAll('.switch-input').forEach(input => {
      input.addEventListener('change', (e) => {
        hapticFeedback('light');
        this.updateSetting(e.target.dataset.setting, e.target.checked);
      });
    });

    // Select changes
    this.container.querySelectorAll('select[data-setting]').forEach(select => {
      select.addEventListener('change', (e) => {
        hapticFeedback('light');
        this.updateSetting(e.target.dataset.setting, e.target.value);
      });
    });

    // Navigation items
    this.container.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        hapticFeedback('light');
        this.handleAction(btn.dataset.action);
      });
    });
  }

  async updateSetting(key, value) {
    try {
      await api.updateSettings({ [key]: value });

      // Apply theme immediately
      if (key === 'theme') {
        this.applyTheme(value);
      }

      // Update local settings object
      if (this.settings) {
        this.settings[key] = value;
      }

      toast.success('Настройка сохранена');
    } catch (error) {
      console.error('Failed to update setting:', error);
      toast.error('Не удалось сохранить настройку');

      // Revert UI
      const input = this.container.querySelector(`[data-setting="${key}"]`);
      if (input) {
        if (input.type === 'checkbox') {
          input.checked = !value;
        } else {
          input.value = this.settings?.[key] || '';
        }
      }
    }
  }

  applyTheme(theme) {
    const root = document.documentElement;
    const app = document.getElementById('app');

    if (theme === 'system') {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
      app.dataset.theme = prefersDark ? 'dark' : 'light';
    } else {
      app.dataset.theme = theme;
    }

    // Notify Telegram Web App
    const tg = window.Telegram?.WebApp;
    if (tg?.setHeaderColor) {
      const bgColor = theme === 'light' ? '#FFFFFF' : '#080808';
      tg.setHeaderColor(bgColor);
    }
  }

  handleAction(action) {
    switch (action) {
      case 'about':
        this.showAbout();
        break;
      case 'privacy':
        router.navigate('/privacy');
        break;
      case 'terms':
        router.navigate('/terms');
        break;
      case 'logout':
        this.confirmLogout();
        break;
      case 'admin-panel':
        router.navigate('/admin');
        break;
    }
  }

  showAbout() {
    eventBus.emit(EVENTS.MODAL_OPEN, {
      title: 'О приложении',
      content: `
        <div style="text-align: center; padding: var(--space-md);">
          <div style="width: 80px; height: 80px; border-radius: var(--radius-xl); background: linear-gradient(135deg, var(--accent-primary), #FFAA00); display: flex; align-items: center; justify-content: center; margin: 0 auto var(--space-lg);">
            <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#080808" stroke-width="2">
              <path d="M12 2L2 7l10 5 10-5-10-5zM2 17l10 5 10-5M2 12l10 5 10-5"/>
            </svg>
          </div>
          <h3 style="font-size: var(--font-size-xl); font-weight: bold; margin-bottom: var(--space-xs);">тест</h3>
          <p style="color: var(--text-secondary); margin-bottom: var(--space-lg);">Каталог товаров в Telegram</p>
          <p style="font-size: var(--font-size-sm); color: var(--text-muted);">Версия 1.0.0</p>
          <p style="font-size: var(--font-size-sm); color: var(--text-muted); margin-top: var(--space-lg);">Сделано с ❤️ для Telegram Mini Apps</p>
        </div>
      `,
    });
  }

  confirmLogout() {
    eventBus.emit(EVENTS.MODAL_OPEN, {
      title: 'Выйти из аккаунта?',
      content: `
        <div style="padding: var(--space-md); text-align: center;">
          <p style="margin-bottom: var(--space-lg);">Вы уверены, что хотите выйти? Вам придётся войти снова через Telegram.</p>
          <div style="display: flex; gap: var(--space-md); justify-content: center;">
            <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
            <button class="btn btn-danger" onclick="settingsScreen.doLogout()">Выйти</button>
          </div>
        </div>
      `,
    });
  }

  doLogout() {
    modal.close();
    eventBus.emit(EVENTS.AUTH_LOGOUT);
    toast.success('Вы вышли из аккаунта');
    router.navigate('/');
  }
}

export const settingsScreen = new SettingsScreen();
export { SettingsScreen };