/* API Service Layer */

import { storage } from './utils/helpers.js';
import { eventBus, EVENTS } from './utils/eventBus.js';

class ApiService {
  constructor() {
    // Use Vite environment variable for API base URL
    // In development (Vite dev server): uses proxy to backend
    // In production: should be set to backend's public URL (e.g., https://backend-xxx.up.railway.app/api)
    this.baseUrl = import.meta.env.VITE_API_URL || '/api';
    this.token = null;
    this.refreshPromise = null;
  }

  /**
   * Set authentication token
   */
  setToken(token) {
    this.token = token;
    if (token) {
      storage.set('auth_token', token);
    } else {
      storage.remove('auth_token');
    }
  }

  /**
   * Get authentication token
   */
  getToken() {
    if (!this.token) {
      this.token = storage.get('auth_token');
    }
    return this.token;
  }

  /**
   * Clear token
   */
  clearToken() {
    this.token = null;
    storage.remove('auth_token');
  }

  /**
   * Build headers
   */
  getHeaders() {
    const headers = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };

    const token = this.getToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    // Add Telegram initData if available
    const initData = storage.get('telegram_init_data');
    if (initData) {
      headers['X-Telegram-Init-Data'] = initData;
    }

    return headers;
  }

  /**
   * Make HTTP request
   */
  async request(endpoint, options = {}) {
    const url = `${this.baseUrl}${endpoint}`;
    const config = {
      headers: this.getHeaders(),
      ...options,
    };

    if (config.body && typeof config.body === 'object') {
      config.body = JSON.stringify(config.body);
    }

    try {
      const response = await fetch(url, config);

      // Handle 401 - try to refresh token
      if (response.status === 401 && !endpoint.includes('/auth/')) {
        const refreshed = await this.refreshToken();
        if (refreshed) {
          // Retry with new token
          config.headers = this.getHeaders();
          return fetch(url, config);
        } else {
          // Refresh failed, logout
          this.clearToken();
          eventBus.emit(EVENTS.AUTH_LOGOUT);
          throw new Error('Authentication expired');
        }
      }

      if (!response.ok) {
        const error = await response.json().catch(() => ({}));
        throw new Error(error.detail || `HTTP ${response.status}`);
      }

      // Handle empty responses
      const contentType = response.headers.get('content-type');
      if (contentType && contentType.includes('application/json')) {
        return response.json();
      }

      return response.text();
    } catch (error) {
      if (error.name === 'TypeError' && error.message.includes('fetch')) {
        throw new Error('Сервер недоступен. Проверьте подключение к интернету.');
      }
      throw error;
    }
  }

  /**
   * Refresh access token
   */
  async refreshToken() {
    if (this.refreshPromise) {
      return this.refreshPromise;
    }

    this.refreshPromise = (async () => {
      try {
        const response = await fetch(`${this.baseUrl}/auth/refresh`, {
          method: 'POST',
          headers: this.getHeaders(),
        });

        if (response.ok) {
          const data = await response.json();
          this.setToken(data.access_token);
          return true;
        }
      } catch {
        // Ignore
      }
      return false;
    })();

    const result = await this.refreshPromise;
    this.refreshPromise = null;
    return result;
  }

  // ===== Auth =====

  /**
   * Authenticate with Telegram Web App initData
   */
  async authWithTelegram(initData) {
    const response = await this.request('/auth/webapp', {
      method: 'POST',
      body: { init_data: initData },
    });

    if (response.access_token) {
      this.setToken(response.access_token);
      storage.set('telegram_init_data', initData);
    }

    return response;
  }

  /**
   * Get current user
   */
  async getCurrentUser() {
    return this.request('/auth/me');
  }

  // ===== Categories =====

  /**
   * Get all categories
   */
  async getCategories(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/categories?${query}`);
  }

  /**
   * Get category by ID
   */
  async getCategory(id) {
    return this.request(`/categories/${id}`);
  }

  /**
   * Get category by slug
   */
  async getCategoryBySlug(slug) {
    return this.request(`/categories/slug/${slug}`);
  }

  // ===== Products =====

  /**
   * Get products list
   */
  async getProducts(params = {}) {
    const query = new URLSearchParams(params).toString();
    return this.request(`/products?${query}`);
  }

  /**
   * Get featured products
   */
  async getFeaturedProducts(limit = 10) {
    return this.request(`/products/featured?limit=${limit}`);
  }

  /**
   * Get product by ID
   */
  async getProduct(id) {
    return this.request(`/products/${id}`);
  }

  /**
   * Get product by slug
   */
  async getProductBySlug(slug) {
    return this.request(`/products/slug/${slug}`);
  }

  // ===== Settings =====

  /**
   * Get user settings
   */
  async getSettings() {
    return this.request('/settings');
  }

  /**
   * Update user settings
   */
  async updateSettings(data) {
    const response = await this.request('/settings', {
      method: 'PATCH',
      body: data,
    });
    eventBus.emit(EVENTS.SETTINGS_UPDATED, response);
    return response;
  }
}

// Export singleton instance
export const api = new ApiService();

// Export class for testing
export { ApiService };