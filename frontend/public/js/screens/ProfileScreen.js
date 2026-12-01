/* Profile Screen */

import { api } from '../api.js';
import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { loading } from '../components/Loading.js';
import { hapticFeedback, createElement, formatRelativeTime } from '../utils/helpers.js';

class ProfileScreen {
  constructor() {
    this.container = null;
    this.user = null;
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');

    // Show header
    this.updateHeader();

    // Show loading
    this.container.innerHTML = `
      <div class="profile-screen">
        <div class="skeleton" style="height: 200px; border-radius: var(--radius-lg);"></div>
      </div>
    `;

    try {
      this.user = await api.getCurrentUser();
      this.renderProfile();
    } catch (error) {
      console.error('Failed to load profile:', error);
      toast.error('Не удалось загрузить профиль');
      this.renderProfile(); // Render with placeholder
    }

    // Update bottom nav
    this.updateBottomNav('profile');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Профиль';
    btnBack.style.display = 'flex';
    btnBack.onclick = () => router.back();
    headerActions.innerHTML = `
      <button id="btn-edit-profile" class="btn btn-ghost btn-icon" aria-label="Редактировать профиль">
        <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
          <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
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

  renderProfile() {
    const u = this.user || {
      first_name: 'Пользователь',
      username: null,
      is_premium: false,
      photo_url: null,
      created_at: new Date().toISOString(),
    };

    const name = [u.first_name, u.last_name].filter(Boolean).join(' ') || 'Пользователь';
    const joinedDate = u.created_at ? formatRelativeTime(u.created_at) : 'Недавно';

    this.container.innerHTML = `
      <div class="profile-screen">
        <!-- Profile Header -->
        <div class="profile-header">
          ${u.photo_url ? `
            <img src="${u.photo_url}" alt="" class="profile-avatar">
          ` : `
            <div class="profile-avatar" style="display: flex; align-items: center; justify-content: center; font-size: 32px; font-weight: bold; color: var(--accent-primary); background: var(--bg-card); border: 2px solid var(--border-color);">
              ${name.charAt(0).toUpperCase()}
            </div>
          `}
          <h2 class="profile-name">${name}</h2>
          ${u.username ? `<p class="profile-username">@${u.username}</p>` : ''}
          ${u.is_premium ? `<span style="display: inline-flex; align-items: center; gap: 4px; padding: 4px 10px; background: linear-gradient(135deg, var(--accent-primary), #FFAA00); color: var(--bg-primary); border-radius: var(--radius-full); font-size: var(--font-size-xs); font-weight: bold; margin-top: var(--space-sm);">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2L15.09 8.26L22 9.27L17 14.14L18.18 21.02L12 17.77L5.82 21.02L7 14.14L2 9.27L8.91 8.26L12 2Z"/></svg>
            Telegram Premium
          </span>` : ''}

          <div class="profile-stats">
            <div class="stat-item">
              <div class="stat-value">—</div>
              <div class="stat-label">Заказов</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">—</div>
              <div class="stat-label">Избранное</div>
            </div>
            <div class="stat-item">
              <div class="stat-value">${joinedDate}</div>
              <div class="stat-label">В приложении</div>
            </div>
          </div>
        </div>

        <!-- Menu Items -->
        <section class="settings-section">
          <h3 class="settings-section-title">Мои данные</h3>
          <div class="settings-list">
            ${this.createNavigationItem({
              id: 'edit-profile',
              title: 'Редактировать профиль',
              description: 'Имя, фото, контакты',
            })}
            ${this.createNavigationItem({
              id: 'addresses',
              title: 'Адреса доставки',
              description: 'Управление адресами',
            })}
            ${this.createNavigationItem({
              id: 'payment-methods',
              title: 'Способы оплаты',
              description: 'Карты и кошельки',
            })}
          </div>
        </section>

        <section class="settings-section">
          <h3 class="settings-section-title">Моя активность</h3>
          <div class="settings-list">
            ${this.createNavigationItem({
              id: 'orders',
              title: 'Мои заказы',
              description: 'История покупок',
            })}
            ${this.createNavigationItem({
              id: 'favorites',
              title: 'Избранное',
              description: 'Сохранённые товары',
            })}
            ${this.createNavigationItem({
              id: 'history',
              title: 'История просмотров',
              description: 'Недавно просмотренные',
            })}
          </div>
        </section>

        <section class="settings-section">
          <h3 class="settings-section-title">Поддержка</h3>
          <div class="settings-list">
            ${this.createNavigationItem({
              id: 'help',
              title: 'Помощь и FAQ',
              description: 'Ответы на частые вопросы',
            })}
            ${this.createNavigationItem({
              id: 'support',
              title: 'Связаться с поддержкой',
              description: 'Написать в чат поддержки',
            })}
          </div>
        </section>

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
      </div>
    `;

    this.setupEventListeners();
    loading.hideAll();
  }

  createNavigationItem({ id, title, description, variant = 'default' }) {
    const titleStyle = variant === 'danger' ? 'style="color: var(--error-color);"' : '';
    return `
      <button class="settings-item" data-action="${id}" ${titleStyle}>
        <div class="settings-item-content">
          <div class="settings-item-title" ${titleStyle}>${title}</div>
          <div class="settings-item-description">${description}</div>
        </div>
        <svg class="settings-item-arrow" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <polyline points="6 9 12 15 18 9"/>
        </svg>
      </button>
    `;
  }

  setupEventListeners() {
    // Edit profile button
    const btnEdit = document.getElementById('btn-edit-profile');
    btnEdit?.addEventListener('click', () => {
      hapticFeedback('light');
      router.navigate('/edit-profile');
    });

    // Navigation items
    this.container.querySelectorAll('[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        hapticFeedback('light');
        this.handleAction(btn.dataset.action);
      });
    });
  }

  handleAction(action) {
    switch (action) {
      case 'edit-profile':
        router.navigate('/edit-profile');
        break;
      case 'addresses':
        router.navigate('/addresses');
        break;
      case 'payment-methods':
        router.navigate('/payment-methods');
        break;
      case 'orders':
        router.navigate('/orders');
        break;
      case 'favorites':
        router.navigate('/favorites');
        break;
      case 'history':
        router.navigate('/history');
        break;
      case 'help':
        router.navigate('/help');
        break;
      case 'support':
        router.navigate('/support');
        break;
      case 'logout':
        this.confirmLogout();
        break;
    }
  }

  confirmLogout() {
    eventBus.emit(EVENTS.MODAL_OPEN, {
      title: 'Выйти из аккаунта?',
      content: `
        <div style="padding: var(--space-md); text-align: center;">
          <p style="margin-bottom: var(--space-lg);">Вы уверены, что хотите выйти? Вам придётся войти снова через Telegram.</p>
          <div style="display: flex; gap: var(--space-md); justify-content: center;">
            <button class="btn btn-secondary" onclick="modal.close()">Отмена</button>
            <button class="btn btn-danger" onclick="profileScreen.doLogout()">Выйти</button>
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

export const profileScreen = new ProfileScreen();
export { ProfileScreen };