/* Forms Screen - Example forms with validation */

import { router } from '../router.js';
import { eventBus, EVENTS } from '../utils/eventBus.js';
import { toast } from '../components/Toast.js';
import { modal } from '../components/Modal.js';
import { hapticFeedback, createElement } from '../utils/helpers.js';

class FormsScreen {
  constructor() {
    this.container = null;
  }

  async render(params = {}) {
    this.container = document.getElementById('main-content');

    // Show header
    this.updateHeader();

    // Render forms
    this.container.innerHTML = `
      <div class="form-screen">
        <div class="form-container">
          <h1 class="form-title">Обратная связь</h1>
          <p class="form-subtitle">Заполните форму, и мы свяжемся с вами</p>

          <form id="feedback-form" novalidate>
            <div class="form-section">
              <h3 class="form-section-title">Контактные данные</h3>

              <div class="form-row">
                <div class="form-group">
                  <label class="form-label" for="first-name">Имя <span aria-hidden="true">*</span></label>
                  <input type="text" class="form-input" id="first-name" name="first_name" required autocomplete="given-name" placeholder="Введите имя">
                  <span class="form-error" id="first-name-error"></span>
                </div>
                <div class="form-group">
                  <label class="form-label" for="last-name">Фамилия</label>
                  <input type="text" class="form-input" id="last-name" name="last_name" autocomplete="family-name" placeholder="Введите фамилию">
                </div>
              </div>

              <div class="form-group">
                <label class="form-label" for="email">Email <span aria-hidden="true">*</span></label>
                <input type="email" class="form-input" id="email" name="email" required autocomplete="email" placeholder="email@example.com">
                <span class="form-error" id="email-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="phone">Телефон</label>
                <input type="tel" class="form-input" id="phone" name="phone" autocomplete="tel" placeholder="+7 (XXX) XXX-XX-XX">
                <span class="form-error" id="phone-error"></span>
              </div>
            </div>

            <div class="form-section">
              <h3 class="form-section-title">Сообщение</h3>

              <div class="form-group">
                <label class="form-label" for="subject">Тема <span aria-hidden="true">*</span></label>
                <select class="form-input" id="subject" name="subject" required>
                  <option value="">Выберите тему</option>
                  <option value="question">Общий вопрос</option>
                  <option value="order">Вопрос по заказу</option>
                  <option value="complaint">Жалоба</option>
                  <option value="suggestion">Предложение</option>
                  <option value="other">Другое</option>
                </select>
                <span class="form-error" id="subject-error"></span>
              </div>

              <div class="form-group">
                <label class="form-label" for="message">Текст сообщения <span aria-hidden="true">*</span></label>
                <textarea class="form-input" id="message" name="message" required rows="5" placeholder="Опишите вашу проблему или вопрос..." style="resize: vertical; min-height: 120px;"></textarea>
                <span class="form-hint">Минимум 10 символов</span>
                <span class="form-error" id="message-error"></span>
              </div>
            </div>

            <div class="form-section">
              <h3 class="form-section-title">Дополнительно</h3>

              <div class="form-group">
                <label class="checkbox-wrapper">
                  <input type="checkbox" class="checkbox-input" id="newsletter" name="newsletter">
                  <span class="checkbox-box"></span>
                  <span class="checkbox-label">Подписаться на рассылку новостей и акций</span>
                </label>
              </div>

              <div class="form-group">
                <label class="checkbox-wrapper">
                  <input type="checkbox" class="checkbox-input" id="privacy" name="privacy" required>
                  <span class="checkbox-box"></span>
                  <span class="checkbox-label">Согласен с <a href="#" onclick="event.preventDefault(); modal.open({title:'Политика конфиденциальности',content:'<p>Здесь будет текст политики конфиденциальности...</p>'})">политикой конфиденциальности</a> <span aria-hidden="true">*</span></span>
                </label>
                <span class="form-error" id="privacy-error"></span>
              </div>
            </div>

            <div class="form-actions">
              <button type="submit" class="btn btn-primary btn-lg btn-full">Отправить</button>
              <button type="button" class="btn btn-secondary btn-lg btn-full" id="btn-reset">Очистить</button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.setupValidation();
    this.setupEventListeners();

    // Update bottom nav
    this.updateBottomNav('settings');
  }

  updateHeader() {
    const headerTitle = document.getElementById('header-title');
    const headerActions = document.getElementById('header-actions');
    const btnBack = document.getElementById('btn-back');

    headerTitle.textContent = 'Обратная связь';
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

  setupValidation() {
    this.form = this.container.querySelector('#feedback-form');
    this.fields = {
      first_name: { element: this.form.querySelector('#first-name'), validate: this.validateRequired },
      last_name: { element: this.form.querySelector('#last-name'), validate: (v) => true },
      email: { element: this.form.querySelector('#email'), validate: this.validateEmail },
      phone: { element: this.form.querySelector('#phone'), validate: this.validatePhone },
      subject: { element: this.form.querySelector('#subject'), validate: this.validateRequired },
      message: { element: this.form.querySelector('#message'), validate: (v) => v.length >= 10 },
      privacy: { element: this.form.querySelector('#privacy'), validate: (v) => v === true },
    };

    // Real-time validation on blur
    Object.entries(this.fields).forEach(([name, field]) => {
      if (field.element) {
        field.element.addEventListener('blur', () => this.validateField(name));
        field.element.addEventListener('input', () => this.clearError(name));
      }
    });
  }

  validateField(name) {
    const field = this.fields[name];
    if (!field || !field.element) return true;

    const value = field.element.type === 'checkbox' ? field.element.checked : field.element.value.trim();
    const isValid = field.validate(value);

    if (!isValid) {
      this.showError(name);
    } else {
      this.clearError(name);
    }

    return isValid;
  }

  validateRequired(value) {
    return value !== '' && value !== false;
  }

  validateEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
  }

  validatePhone(value) {
    if (!value) return true; // Optional
    return /^[\+]?[(]?[0-9]{3}[)]?[-\s\.]?[0-9]{3}[-\s\.]?[0-9]{4,6}$/.test(value);
  }

  showError(name) {
    const field = this.fields[name];
    if (!field || !field.element) return;

    field.element.classList.add('error');
    const errorEl = this.form.querySelector(`#${name}-error`);
    if (errorEl) {
      const messages = {
        first_name: 'Введите имя',
        email: 'Введите корректный email',
        phone: 'Введите корректный номер телефона',
        subject: 'Выберите тему',
        message: 'Сообщение должно содержать минимум 10 символов',
        privacy: 'Необходимо согласие с политикой конфиденциальности',
      };
      errorEl.textContent = messages[name] || 'Заполните это поле';
    }
  }

  clearError(name) {
    const field = this.fields[name];
    if (!field || !field.element) return;

    field.element.classList.remove('error');
    const errorEl = this.form.querySelector(`#${name}-error`);
    if (errorEl) {
      errorEl.textContent = '';
    }
  }

  validateAll() {
    let isValid = true;
    Object.keys(this.fields).forEach(name => {
      if (!this.validateField(name)) {
        isValid = false;
      }
    });
    return isValid;
  }

  setupEventListeners() {
    // Form submit
    this.form.addEventListener('submit', async (e) => {
      e.preventDefault();
      hapticFeedback('light');

      if (!this.validateAll()) {
        // Focus first invalid field
        const firstInvalid = this.form.querySelector('.form-input.error, .checkbox-input:invalid');
        firstInvalid?.focus();
        toast.error('Пожалуйста, заполните все обязательные поля');
        return;
      }

      // Collect form data
      const formData = new FormData(this.form);
      const data = Object.fromEntries(formData.entries());
      data.newsletter = this.form.querySelector('#newsletter').checked;
      data.privacy = this.form.querySelector('#privacy').checked;

      // Simulate submission
      const submitBtn = this.form.querySelector('button[type="submit"]');
      submitBtn.disabled = true;
      submitBtn.textContent = 'Отправка...';

      try {
        // TODO: Send to API
        await new Promise(resolve => setTimeout(resolve, 1500));

        toast.success('Сообщение отправлено! Мы ответим вам в ближайшее время.');
        this.form.reset();
        this.clearAllErrors();
      } catch (error) {
        console.error('Form submission failed:', error);
        toast.error('Не удалось отправить сообщение. Попробуйте позже.');
      } finally {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Отправить';
      }
    });

    // Reset button
    const btnReset = this.form.querySelector('#btn-reset');
    btnReset?.addEventListener('click', () => {
      hapticFeedback('light');
      this.form.reset();
      this.clearAllErrors();
    });
  }

  clearAllErrors() {
    Object.keys(this.fields).forEach(name => this.clearError(name));
  }
}

export const formsScreen = new FormsScreen();
export { FormsScreen };