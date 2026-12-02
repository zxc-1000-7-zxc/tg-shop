/* Main Application Entry Point */

import { router } from './router.js';
import { api } from './api.js';
import { eventBus, EVENTS } from './utils/eventBus.js';
import { toast } from './components/Toast.js';
import { modal } from './components/Modal.js';
import { loading } from './components/Loading.js';
import { homeScreen } from './screens/HomeScreen.js';
import { productScreen } from './screens/ProductScreen.js';
import { categoryScreen } from './screens/CategoryScreen.js';
import { settingsScreen } from './screens/SettingsScreen.js';
import { profileScreen } from './screens/ProfileScreen.js';
import { searchScreen } from './screens/SearchScreen.js';
import { formsScreen } from './screens/FormsScreen.js';
import { adminScreen } from './screens/AdminScreen.js';
import { storage, hapticFeedback, isTelegramWebApp, getTelegramWebApp } from './utils/helpers.js';

// Initialize Telegram Web App
let tg = null;
let tgReady = false;

function initTelegramWebApp() {
  if (!isTelegramWebApp()) {
    console.warn('Not running in Telegram Web App');
    return;
  }

  tg = getTelegramWebApp();

  // Expand to full height
  tg.expand();

  // Enable vertical swipes
  tg.disableVerticalSwipes?.();

  // Set header color
  tg.setHeaderColor?.('#080808');

  // Set background color
  tg.setBackgroundColor?.('#080808');

  // Theme handling
  const applyTelegramTheme = () => {
    const root = document.documentElement;
    const app = document.getElementById('app');

    if (tg.colorScheme === 'dark') {
      app.dataset.theme = 'dark';
      root.style.setProperty('--bg-primary', '#080808');
      root.style.setProperty('--bg-secondary', '#111111');
      root.style.setProperty('--bg-card', '#191919');
      root.style.setProperty('--text-primary', '#FFFFFF');
      root.style.setProperty('--text-secondary', '#999999');
      root.style.setProperty('--border-color', '#292929');
    } else {
      app.dataset.theme = 'light';
      root.style.setProperty('--bg-primary', '#FFFFFF');
      root.style.setProperty('--bg-secondary', '#F5F5F5');
      root.style.setProperty('--bg-card', '#FFFFFF');
      root.style.setProperty('--text-primary', '#080808');
      root.style.setProperty('--text-secondary', '#666666');
      root.style.setProperty('--border-color', '#E0E0E0');
    }

    // Update header color
    tg.setHeaderColor?.(tg.colorScheme === 'dark' ? '#080808' : '#FFFFFF');
  };

  applyTelegramTheme();

  // Listen for theme changes
  tg.onEvent?.('themeChanged', applyTelegramTheme);

  // Viewport changes
  tg.onEvent?.('viewportChanged', (isStateStable) => {
    if (isStateStable) {
      document.documentElement.style.setProperty('--viewport-height', `${tg.viewportHeight}px`);
    }
  });

  // Back button
  tg.onEvent?.('backButtonClicked', () => {
    router.back();
  });

  // Main button
  tg.onEvent?.('mainButtonClicked', () => {
    eventBus.emit(EVENTS.TELEGRAM_READY, { type: 'mainButton' });
  });

  // Settings button
  tg.onEvent?.('settingsButtonClicked', () => {
    router.navigate('/settings');
  });

  // Handle initData for authentication
  if (tg.initData) {
    storage.set('telegram_init_data', tg.initData);
    authenticateWithTelegram(tg.initData);
  }

  tgReady = true;
  eventBus.emit(EVENTS.TELEGRAM_READY, { tg });
}

async function authenticateWithTelegram(initData) {
  try {
    const response = await api.authWithTelegram(initData);
    if (response.user) {
      eventBus.emit(EVENTS.AUTH_LOGIN, response.user);
    }
  } catch (error) {
    console.error('Telegram authentication failed:', error);
  }
}

// Initialize app when DOM is ready
async function initApp() {
  // Initialize Telegram Web App
  initTelegramWebApp();

  // Show app after splash
  const splashScreen = document.getElementById('splash-screen');
  const app = document.getElementById('app');

  // Minimum splash duration for better UX
  await new Promise(resolve => setTimeout(resolve, 800));

  // Hide splash, show app
  splashScreen.style.opacity = '0';
  splashScreen.style.transform = 'scale(1.05)';

  setTimeout(() => {
    splashScreen.style.display = 'none';
    app.style.display = 'flex';
    requestAnimationFrame(() => {
      app.style.opacity = '1';
      app.style.transform = 'scale(1)';
    });
  }, 300);

  // Configure router
  configureRoutes();

  // Start router
  router.start();

  // Setup global event listeners
  setupGlobalListeners();

  // Handle auth events
  eventBus.on(EVENTS.AUTH_LOGIN, (user) => {
    console.log('User logged in:', user);
  });

  eventBus.on(EVENTS.AUTH_LOGOUT, () => {
    api.clearToken();
    storage.remove('telegram_init_data');
    router.navigate('/');
  });
}

function configureRoutes() {
  // Public routes
  router.add('/', { screen: homeScreen });
  router.add('/category/:slug', { screen: categoryScreen });
  router.add('/product/:slug', { screen: productScreen });
  router.add('/search', { screen: searchScreen });

  // Auth required routes
  router.add('/settings', {
    screen: settingsScreen,
    guards: [requireAuth],
  });
  router.add('/profile', {
    screen: profileScreen,
    guards: [requireAuth],
  });
  router.add('/forms', {
    screen: formsScreen,
  });

  // Admin routes (require admin access)
  router.add('/admin', {
    screen: adminScreen,
    guards: [requireAuth, requireAdmin],
  });
  router.add('/admin/login', { screen: adminLoginScreen });

  // Placeholder routes
  router.add('/edit-profile', { screen: createPlaceholderScreen('Редактировать профиль') });
  router.add('/addresses', { screen: createPlaceholderScreen('Адреса доставки') });
  router.add('/payment-methods', { screen: createPlaceholderScreen('Способы оплаты') });
  router.add('/orders', { screen: createPlaceholderScreen('Мои заказы') });
  router.add('/favorites', { screen: createPlaceholderScreen('Избранное') });
  router.add('/history', { screen: createPlaceholderScreen('История просмотров') });
  router.add('/help', { screen: createPlaceholderScreen('Помощь и FAQ') });
  router.add('/support', { screen: createPlaceholderScreen('Поддержка') });
  router.add('/privacy', { screen: createPlaceholderScreen('Политика конфиденциальности') });
  router.add('/terms', { screen: createPlaceholderScreen('Условия использования') });
}

function createPlaceholderScreen(title) {
  return {
    async render() {
      const container = document.getElementById('main-content');
      container.innerHTML = `
        <div class="empty-state">
          <h3 class="empty-title">${title}</h3>
          <p class="empty-text">Эта страница в разработке</p>
        </div>
      `;

      const headerTitle = document.getElementById('header-title');
      const btnBack = document.getElementById('btn-back');
      const headerActions = document.getElementById('header-actions');

      headerTitle.textContent = title;
      btnBack.style.display = 'flex';
      btnBack.onclick = () => router.back();
      headerActions.innerHTML = '';
    },
  };
}

async function requireAuth() {
  const token = api.getToken();
  if (!token) {
    // Try to authenticate with Telegram initData
    const initData = storage.get('telegram_init_data');
    if (initData) {
      try {
        await authenticateWithTelegram(initData);
        return true;
      } catch {
        // Fall through to redirect
      }
    }

    // Store intended route and redirect to home
    const currentRoute = router.getCurrentRoute();
    if (currentRoute) {
      sessionStorage.setItem('redirect_after_auth', currentRoute.hash);
    }
    router.navigate('/');
    toast.info('Пожалуйста, откройте приложение через Telegram для входа');
    return false;
  }
  return true;
}

async function requireAdmin() {
  // Fast check: localStorage admin session (set after password login)
  if (storage.get('is_admin') === true) {
    return true;
  }

  // Check if user is admin via API (user.is_admin flag or hardcoded IDs)
  try {
    const user = await api.getCurrentUser();
    if (user.is_admin) {
      return true;
    }
    // Check hardcoded admin Telegram IDs from settings
    const adminIds = storage.get('admin_telegram_ids') || [];
    if (adminIds.includes(user.id)) {
      return true;
    }
  } catch {
    // Ignore errors, fall through
  }

  // Redirect to admin login
  router.navigate('/admin/login');
  return false;
}

// Admin login screen (password-based)
const adminLoginScreen = {
  async render() {
    const container = document.getElementById('main-content');
    container.innerHTML = `
      <div class="form-screen">
        <div class="form-container">
          <h1 class="form-title">Админ панель</h1>
          <p class="form-subtitle">Введите пароль для доступа</p>

          <form id="admin-login-form" novalidate>
            <div class="form-group">
              <label class="form-label" for="admin-password">Пароль *</label>
              <input type="password" class="form-input" id="admin-password" name="password" required autocomplete="current-password" placeholder="Введите пароль">
              <span class="form-error" id="admin-password-error"></span>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-lg btn-full">Войти</button>
            </div>
          </form>
        </div>
      </div>
    `;

    const form = container.querySelector('#admin-login-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const password = form.querySelector('#admin-password').value;

      try {
        const response = await api.request('/admin/login', {
          method: 'POST',
          body: { password },
        });

        // Store admin session flag (keep Telegram token for API calls)
        storage.set('is_admin', true);
        storage.set('admin_session', response.access_token);

        toast.success('Добро пожаловать в админ панель!');
        router.navigate('/admin');
      } catch (error) {
        console.error('Admin login failed:', error);
        const errorEl = form.querySelector('#admin-password-error');
        if (errorEl) errorEl.textContent = 'Неверный пароль';
        form.querySelector('#admin-password').classList.add('error');
      }
    });

    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Админ панель';
    btnBack.style.display = 'flex';
    btnBack.onclick = () => router.back();
    headerActions.innerHTML = '';
  },
};

function setupGlobalListeners() {
  // Bottom navigation
  document.querySelectorAll('.nav-item').forEach(item => {
    item.addEventListener('click', (e) => {
      e.preventDefault();
      const screen = item.dataset.screen;
      hapticFeedback('light');

      switch (screen) {
        case 'home':
          router.navigate('/');
          break;
        case 'catalog':
          router.navigate('/category/all');
          break;
        case 'profile':
          router.navigate('/profile');
          break;
        case 'settings':
          router.navigate('/settings');
          break;
      }
    });
  });

  // Handle hash changes for browser back/forward
  window.addEventListener('popstate', () => {
    router.handleHashChange();
  });

  // Keyboard shortcuts
  document.addEventListener('keydown', (e) => {
    // ESC to close modals
    if (e.key === 'Escape') {
      modal.close();
    }
  });

  // Online/offline detection
  window.addEventListener('online', () => {
    toast.success('Соединение восстановлено');
  });

  window.addEventListener('offline', () => {
    toast.warning('Нет подключения к интернету', { duration: 0 });
  });

  // Visibility change
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && tg?.initData) {
      // Re-validate when app becomes visible
      authenticateWithTelegram(tg.initData);
    }
  });
}

// Export for debugging
window.app = {
  router,
  api,
  eventBus,
  toast,
  modal,
  loading,
  homeScreen,
  productScreen,
  categoryScreen,
  settingsScreen,
  profileScreen,
  searchScreen,
  formsScreen,
  adminScreen,
};

// Initialize
document.addEventListener('DOMContentLoaded', initApp);

// Handle errors globally
window.addEventListener('error', (e) => {
  console.error('Global error:', e.error);
  toast.error('Произошла ошибка. Попробуйте обновить страницу.');
});

window.addEventListener('unhandledrejection', (e) => {
  console.error('Unhandled rejection:', e.reason);
  toast.error('Произошла ошибка. Попробуйте обновить страницу.');
});