/* Simple Event Bus for cross-component communication */

class EventBus {
  constructor() {
    this.events = new Map();
    this.onceEvents = new Map();
  }

  /**
   * Subscribe to an event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  on(event, callback) {
    if (!this.events.has(event)) {
      this.events.set(event, new Set());
    }
    this.events.get(event).add(callback);

    // Return unsubscribe function
    return () => this.off(event, callback);
  }

  /**
   * Subscribe to an event once
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   * @returns {Function} Unsubscribe function
   */
  once(event, callback) {
    if (!this.onceEvents.has(event)) {
      this.onceEvents.set(event, new Set());
    }
    this.onceEvents.get(event).add(callback);

    return () => this.offOnce(event, callback);
  }

  /**
   * Unsubscribe from an event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  off(event, callback) {
    if (this.events.has(event)) {
      this.events.get(event).delete(callback);
      if (this.events.get(event).size === 0) {
        this.events.delete(event);
      }
    }
  }

  /**
   * Unsubscribe from a once event
   * @param {string} event - Event name
   * @param {Function} callback - Callback function
   */
  offOnce(event, callback) {
    if (this.onceEvents.has(event)) {
      this.onceEvents.get(event).delete(callback);
      if (this.onceEvents.get(event).size === 0) {
        this.onceEvents.delete(event);
      }
    }
  }

  /**
   * Emit an event
   * @param {string} event - Event name
   * @param {...any} args - Arguments to pass to callbacks
   */
  emit(event, ...args) {
    // Regular callbacks
    if (this.events.has(event)) {
      this.events.get(event).forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in event handler for "${event}":`, error);
        }
      });
    }

    // Once callbacks
    if (this.onceEvents.has(event)) {
      this.onceEvents.get(event).forEach(callback => {
        try {
          callback(...args);
        } catch (error) {
          console.error(`Error in once handler for "${event}":`, error);
        }
      });
      this.onceEvents.delete(event);
    }
  }

  /**
   * Remove all listeners for an event
   * @param {string} event - Event name
   */
  offAll(event) {
    this.events.delete(event);
    this.onceEvents.delete(event);
  }

  /**
   * Remove all listeners for all events
   */
  clear() {
    this.events.clear();
    this.onceEvents.clear();
  }

  /**
   * Get listener count for an event
   * @param {string} event - Event name
   * @returns {number}
   */
  listenerCount(event) {
    let count = 0;
    if (this.events.has(event)) count += this.events.get(event).size;
    if (this.onceEvents.has(event)) count += this.onceEvents.get(event).size;
    return count;
  }
}

// Export singleton instance
export const eventBus = new EventBus();

// Export class for testing
export { EventBus };

// Common event names
export const EVENTS = {
  // Navigation
  NAVIGATE: 'navigate',
  ROUTE_CHANGE: 'route:change',
  BACK: 'navigation:back',

  // Auth
  AUTH_LOGIN: 'auth:login',
  AUTH_LOGOUT: 'auth:logout',
  AUTH_TOKEN_REFRESH: 'auth:token:refresh',
  AUTH_USER_UPDATE: 'auth:user:update',

  // UI
  TOAST_SHOW: 'toast:show',
  TOAST_HIDE: 'toast:hide',
  MODAL_OPEN: 'modal:open',
  MODAL_CLOSE: 'modal:close',
  LOADING_START: 'loading:start',
  LOADING_END: 'loading:end',

  // Data
  PRODUCTS_LOADED: 'products:loaded',
  PRODUCT_SELECTED: 'product:selected',
  CATEGORIES_LOADED: 'categories:loaded',
  CATEGORY_SELECTED: 'category:selected',
  SETTINGS_LOADED: 'settings:loaded',
  SETTINGS_UPDATED: 'settings:updated',

  // Cart (future)
  CART_ADD: 'cart:add',
  CART_REMOVE: 'cart:remove',
  CART_UPDATE: 'cart:update',
  CART_CLEAR: 'cart:clear',

  // Theme
  THEME_CHANGE: 'theme:change',

  // Telegram
  TELEGRAM_READY: 'telegram:ready',
  TELEGRAM_THEME_CHANGED: 'telegram:theme:changed',
  TELEGRAM_VIEWPORT_CHANGED: 'telegram:viewport:changed',
};