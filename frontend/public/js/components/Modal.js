/* Modal / Bottom Sheet Component */

import { eventBus, EVENTS } from '../utils/eventBus.js';
import { createElement } from '../utils/helpers.js';

class Modal {
  constructor() {
    this.overlay = null;
    this.content = null;
    this.titleEl = null;
    this.bodyEl = null;
    this.closeBtn = null;
    this.isOpen = false;
    this.onCloseCallbacks = [];
    this.init();
  }

  init() {
    this.overlay = document.getElementById('modal-overlay');
    this.content = this.overlay?.querySelector('.modal-content');
    this.titleEl = this.overlay?.querySelector('#modal-title');
    this.bodyEl = this.overlay?.querySelector('#modal-body');
    this.closeBtn = this.overlay?.querySelector('#modal-close');

    if (this.closeBtn) {
      this.closeBtn.addEventListener('click', () => this.close());
    }

    if (this.overlay) {
      this.overlay.addEventListener('click', (e) => {
        if (e.target === this.overlay) {
          this.close();
        }
      });
    }

    // Listen for modal events
    eventBus.on(EVENTS.MODAL_OPEN, (options) => this.open(options));
    eventBus.on(EVENTS.MODAL_CLOSE, () => this.close());
  }

  /**
   * Open modal
   * @param {Object} options - { title, content, onClose, size }
   */
  open(options = {}) {
    const { title = '', content = '', onClose = null, size = 'full' } = options;

    if (this.isOpen) {
      this.close();
    }

    this.titleEl.textContent = title;
    this.bodyEl.innerHTML = '';

    if (typeof content === 'string') {
      this.bodyEl.innerHTML = content;
    } else if (content instanceof HTMLElement) {
      this.bodyEl.appendChild(content);
    }

    if (onClose) {
      this.onCloseCallbacks.push(onClose);
    }

    this.overlay.style.display = 'flex';
    this.content.className = `modal-content modal-${size}`;

    // Force reflow for animation
    this.content.offsetHeight;

    this.isOpen = true;
    document.body.style.overflow = 'hidden';

    // Focus trap
    this.trapFocus();

    return new Promise(resolve => {
      this.resolvePromise = resolve;
    });
  }

  /**
   * Close modal
   */
  close() {
    if (!this.isOpen) return;

    this.overlay.style.display = 'none';
    this.isOpen = false;
    document.body.style.overflow = '';

    // Call close callbacks
    this.onCloseCallbacks.forEach(cb => cb());
    this.onCloseCallbacks = [];

    if (this.resolvePromise) {
      this.resolvePromise();
      this.resolvePromise = null;
    }
  }

  /**
   * Trap focus within modal
   */
  trapFocus() {
    const focusableElements = this.content.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];

    const handleTab = (e) => {
      if (e.key !== 'Tab') return;

      if (e.shiftKey) {
        if (document.activeElement === firstElement) {
          e.preventDefault();
          lastElement?.focus();
        }
      } else {
        if (document.activeElement === lastElement) {
          e.preventDefault();
          firstElement?.focus();
        }
      }
    };

    this.content.addEventListener('keydown', handleTab);
    this._focusTrapHandler = handleTab;

    firstElement?.focus();
  }

  /**
   * Remove focus trap
   */
  removeFocusTrap() {
    if (this._focusTrapHandler) {
      this.content.removeEventListener('keydown', this._focusTrapHandler);
      this._focusTrapHandler = null;
    }
  }

  /**
   * Update modal content
   */
  updateContent(content) {
    this.bodyEl.innerHTML = '';
    if (typeof content === 'string') {
      this.bodyEl.innerHTML = content;
    } else if (content instanceof HTMLElement) {
      this.bodyEl.appendChild(content);
    }
  }

  /**
   * Set modal title
   */
  setTitle(title) {
    this.titleEl.textContent = title;
  }
}

// Export singleton instance
export const modal = new Modal();

// Export class for testing
export { Modal };