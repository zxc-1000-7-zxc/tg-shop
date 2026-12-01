/* Toast Notification Component */

import { eventBus, EVENTS } from '../utils/eventBus.js';
import { createElement } from '../utils/helpers.js';

class Toast {
  constructor() {
    this.container = null;
    this.toasts = new Map();
    this.init();
  }

  init() {
    this.container = document.getElementById('toast-container');
    if (!this.container) {
      this.container = createElement('<div id="toast-container" class="toast-container" role="region" aria-label="Уведомления" aria-live="polite"></div>');
      document.body.appendChild(this.container);
    }

    // Listen for toast events
    eventBus.on(EVENTS.TOAST_SHOW, (options) => this.show(options));
    eventBus.on(EVENTS.TOAST_HIDE, (id) => this.hide(id));
  }

  /**
   * Show toast notification
   * @param {Object} options - { message, type, duration, action }
   */
  show(options = {}) {
    const {
      message = '',
      type = 'info', // info, success, error, warning
      duration = 3000,
      action = null, // { text, callback }
    } = options;

    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;

    const toastEl = createElement(`
      <div class="toast ${type}" role="alert" aria-live="assertive" data-toast-id="${id}">
        <span class="toast-message">${message}</span>
        ${action ? `<button class="btn btn-ghost btn-sm toast-action">${action.text}</button>` : ''}
        <button class="btn btn-ghost btn-icon toast-close" aria-label="Закрыть">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <line x1="18" y1="6" x2="6" y2="18"/>
            <line x1="6" y1="6" x2="18" y2="18"/>
          </svg>
        </button>
      </div>
    `);

    const closeBtn = toastEl.querySelector('.toast-close');
    const actionBtn = toastEl.querySelector('.toast-action');

    const hide = () => this.hide(id);

    closeBtn.addEventListener('click', hide);
    if (actionBtn && action.callback) {
      actionBtn.addEventListener('click', () => {
        action.callback();
        hide();
      });
    }

    this.container.appendChild(toastEl);
    this.toasts.set(id, { element: toastEl, timeout: null });

    // Auto-hide
    if (duration > 0) {
      const timeout = setTimeout(hide, duration);
      this.toasts.get(id).timeout = timeout;
    }

    return id;
  }

  /**
   * Hide toast by ID
   */
  hide(id) {
    const toast = this.toasts.get(id);
    if (!toast) return;

    if (toast.timeout) {
      clearTimeout(toast.timeout);
    }

    toast.element.style.animation = 'toast-in 0.2s ease reverse';
    setTimeout(() => {
      toast.element.remove();
      this.toasts.delete(id);
    }, 200);
  }

  /**
   * Hide all toasts
   */
  hideAll() {
    for (const id of this.toasts.keys()) {
      this.hide(id);
    }
  }

  // Convenience methods
  success(message, options = {}) {
    return this.show({ ...options, message, type: 'success' });
  }

  error(message, options = {}) {
    return this.show({ ...options, message, type: 'error', duration: 5000 });
  }

  warning(message, options = {}) {
    return this.show({ ...options, message, type: 'warning', duration: 4000 });
  }

  info(message, options = {}) {
    return this.show({ ...options, message, type: 'info' });
  }
}

// Export singleton instance
export const toast = new Toast();

// Export class for testing
export { Toast };