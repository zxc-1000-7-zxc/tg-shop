/* Loading State Component */

import { eventBus, EVENTS } from '../utils/eventBus.js';
import { createElement } from '../utils/helpers.js';

class LoadingManager {
  constructor() {
    this.loaders = new Map();
    this.globalLoader = null;
    this.init();
  }

  init() {
    // Listen for loading events
    eventBus.on(EVENTS.LOADING_START, (options) => this.show(options));
    eventBus.on(EVENTS.LOADING_END, (id) => this.hide(id));
  }

  /**
   * Show global loading indicator
   */
  showGlobal(message = 'Загрузка...') {
    if (this.globalLoader) return;

    this.globalLoader = createElement(`
      <div class="global-loader" role="status" aria-live="polite" aria-label="${message}">
        <div class="loader-backdrop"></div>
        <div class="loader-content">
          <div class="spinner" aria-hidden="true"></div>
          <p class="loader-message">${message}</p>
        </div>
      </div>
    `);

    document.body.appendChild(this.globalLoader);
    document.body.style.overflow = 'hidden';

    // Add styles if not present
    if (!document.getElementById('loader-styles')) {
      const style = document.createElement('style');
      style.id = 'loader-styles';
      style.textContent = `
        .global-loader {
          position: fixed;
          inset: 0;
          z-index: 1000;
          display: flex;
          align-items: center;
          justify-content: center;
          animation: fade-in 0.2s ease;
        }
        .loader-backdrop {
          position: absolute;
          inset: 0;
          background: rgba(0, 0, 0, 0.7);
        }
        .loader-content {
          position: relative;
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          padding: 24px;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: var(--radius-lg);
          box-shadow: var(--shadow-lg);
        }
        .loader-message {
          color: var(--text-secondary);
          font-size: var(--font-size-sm);
          margin: 0;
        }
      `;
      document.head.appendChild(style);
    }
  }

  /**
   * Hide global loading indicator
   */
  hideGlobal() {
    if (this.globalLoader) {
      this.globalLoader.remove();
      this.globalLoader = null;
      document.body.style.overflow = '';
    }
  }

  /**
   * Show inline loader in container
   */
  show(container, options = {}) {
    const { id = `loader-${Date.now()}`, message = '', skeleton = false, skeletonCount = 4 } = options;

    if (typeof container === 'string') {
      container = document.querySelector(container);
    }

    if (!container) return id;

    let loaderEl;

    if (skeleton) {
      loaderEl = this.createSkeleton(container, skeletonCount);
    } else {
      loaderEl = createElement(`
        <div class="inline-loader" role="status" aria-live="polite" aria-label="${message || 'Загрузка'}" data-loader-id="${id}">
          <div class="spinner" aria-hidden="true"></div>
          ${message ? `<p class="loader-message">${message}</p>` : ''}
        </div>
      `);
      container.innerHTML = '';
      container.appendChild(loaderEl);
    }

    this.loaders.set(id, { element: loaderEl, container, skeleton });
    return id;
  }

  /**
   * Create skeleton loaders
   */
  createSkeleton(container, count) {
    const fragment = document.createDocumentFragment();

    for (let i = 0; i < count; i++) {
      const skeleton = createElement(`
        <div class="skeleton-card">
          <div class="skeleton skeleton-image" style="aspect-ratio: 1/1; border-radius: var(--radius-lg) var(--radius-lg) 0 0;"></div>
          <div class="skeleton-content" style="padding: var(--space-md);">
            <div class="skeleton skeleton-title" style="height: 16px; width: 80%; border-radius: var(--radius-sm); margin-bottom: var(--space-sm);"></div>
            <div class="skeleton skeleton-text" style="height: 12px; width: 60%; border-radius: var(--radius-sm); margin-bottom: var(--space-sm);"></div>
            <div class="skeleton skeleton-text" style="height: 12px; width: 40%; border-radius: var(--radius-sm);"></div>
          </div>
        </div>
      `);
      fragment.appendChild(skeleton);
    }

    container.innerHTML = '';
    container.appendChild(fragment);

    return container;
  }

  /**
   * Hide loader
   */
  hide(id) {
    const loader = this.loaders.get(id);
    if (!loader) return;

    if (loader.skeleton) {
      loader.container.innerHTML = '';
    } else {
      loader.element.remove();
    }

    this.loaders.delete(id);
  }

  /**
   * Hide all loaders
   */
  hideAll() {
    for (const id of this.loaders.keys()) {
      this.hide(id);
    }
    this.hideGlobal();
  }
}

// Export singleton instance
export const loading = new LoadingManager();

// Export class for testing
export { LoadingManager };