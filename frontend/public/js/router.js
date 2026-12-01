/* Client-side Hash Router */

import { eventBus, EVENTS } from './utils/eventBus.js';

class Router {
  constructor() {
    this.routes = new Map();
    this.currentRoute = null;
    this.currentParams = {};
    this.beforeHooks = [];
    this.afterHooks = [];
    this.isNavigating = false;
  }

  /**
   * Add a route
   * @param {string} path - Route path (e.g., '/product/:id')
   * @param {Object} config - Route config { screen, guards?, meta? }
   */
  add(path, config) {
    const keys = [];
    const pattern = path
      .replace(/:([^/]+)/g, (_, key) => {
        keys.push(key);
        return '([^/]+)';
      })
      .replace(/\//g, '\\/');

    this.routes.set(path, {
      pattern: new RegExp(`^${pattern}$`),
      keys,
      ...config,
    });

    return this;
  }

  /**
   * Add before navigation hook
   */
  beforeEach(hook) {
    this.beforeHooks.push(hook);
    return () => {
      const idx = this.beforeHooks.indexOf(hook);
      if (idx > -1) this.beforeHooks.splice(idx, 1);
    };
  }

  /**
   * Add after navigation hook
   */
  afterEach(hook) {
    this.afterHooks.push(hook);
    return () => {
      const idx = this.afterHooks.indexOf(hook);
      if (idx > -1) this.afterHooks.splice(idx, 1);
    };
  }

  /**
   * Navigate to a path
   */
  async navigate(path, options = {}) {
    if (this.isNavigating) return false;

    const hash = path.startsWith('#') ? path : `#${path}`;
    const currentHash = window.location.hash;

    if (currentHash === hash && !options.force) {
      return false;
    }

    this.isNavigating = true;

    try {
      // Run before hooks
      for (const hook of this.beforeHooks) {
        const result = await hook(path, this.currentRoute);
        if (result === false) {
          return false;
        }
      }

      // Update hash
      if (options.replace) {
        window.history.replaceState(null, '', hash);
      } else {
        window.location.hash = hash;
      }

      return true;
    } finally {
      this.isNavigating = false;
    }
  }

  /**
   * Go back in history
   */
  back() {
    window.history.back();
  }

  /**
   * Handle hash change
   */
  async handleHashChange() {
    const hash = window.location.hash.slice(1) || '/';
    await this.matchAndRender(hash);
  }

  /**
   * Match route and render screen
   */
  async matchAndRender(hash) {
    // Find matching route
    for (const [path, route] of this.routes) {
      const match = hash.match(route.pattern);
      if (match) {
        const params = {};
        route.keys.forEach((key, i) => {
          params[key] = decodeURIComponent(match[i + 1]);
        });

        // Check guards
        if (route.guards) {
          for (const guard of route.guards) {
            const canProceed = await guard(params, this.currentRoute);
            if (!canProceed) {
              return false;
            }
          }
        }

        // Update current route
        const previousRoute = this.currentRoute;
        this.currentRoute = { path, hash, params, meta: route.meta };
        this.currentParams = params;

        // Render screen
        if (route.screen && typeof route.screen.render === 'function') {
          await route.screen.render(params, previousRoute?.params);
        }

        // Run after hooks
        for (const hook of this.afterHooks) {
          await hook(this.currentRoute, previousRoute);
        }

        // Emit event
        eventBus.emit(EVENTS.ROUTE_CHANGE, this.currentRoute, previousRoute);

        return true;
      }
    }

    // No route matched - redirect to home
    if (hash !== '/') {
      this.navigate('/');
    }
    return false;
  }

  /**
   * Get current route info
   */
  getCurrentRoute() {
    return this.currentRoute;
  }

  /**
   * Get current params
   */
  getParams() {
    return { ...this.currentParams };
  }

  /**
   * Generate URL for route
   */
  url(path, params = {}) {
    let url = path;
    for (const [key, value] of Object.entries(params)) {
      url = url.replace(`:${key}`, encodeURIComponent(value));
    }
    return `#${url}`;
  }

  /**
   * Start listening for hash changes
   */
  start() {
    window.addEventListener('hashchange', () => this.handleHashChange());
    // Initial load
    this.handleHashChange();
  }
}

// Export singleton instance
export const router = new Router();

// Export class for testing
export { Router };