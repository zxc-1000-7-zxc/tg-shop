# Тест - Telegram Mini App

Telegram Mini App каталог товаров с чёрно-жёлтым дизайном.

## 🏗 Архитектура

```
tg-bot-123123123/
├── backend/                 # Python Backend (FastAPI + aiogram)
│   ├── app/
│   │   ├── api/            # FastAPI routes
│   │   ├── bot/            # aiogram 3.x bot
│   │   ├── core/           # Config, DB, Security
│   │   ├── models/         # SQLAlchemy models
│   │   ├── schemas/        # Pydantic schemas
│   │   └── services/       # Business logic
│   ├── alembic/            # DB migrations
│   ├── requirements.txt
│   └── Dockerfile
├── frontend/               # Telegram Mini App (Vanilla JS + Vite)
│   ├── public/
│   │   ├── css/            # Stylesheets
│   │   ├── js/             # JavaScript modules
│   │   │   ├── components/ # Reusable UI components
│   │   │   ├── screens/    # Screen modules
│   │   │   └── utils/      # Utilities
│   │   └── assets/         # Static assets
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## 🚀 Быстрый старт

### Предварительные требования
- Docker & Docker Compose
- Node.js 20+ (для локальной разработки фронтенда)
- Python 3.12+ (для локальной разработки бэкенда)

### 1. Настройка окружения

```bash
# Клонируйте репозиторий
cd tg-bot-123123123

# Скопируйте примеры конфигурации
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

Отредактируйте `backend/.env` и добавьте ваш Telegram Bot Token:
```env
BOT_TOKEN=your_bot_token_from_botfather
BOT_USERNAME=your_bot_username
```

### 2. Запуск через Docker Compose

```bash
# Собрать и запустить все сервисы
docker-compose up --build

# Или в фоновом режиме
docker-compose up -d --build
```

Сервисы будут доступны:
- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Docs**: http://localhost:8000/docs
- **Database**: localhost:3306

### 3. Локальная разработка (без Docker)

#### Backend
```bash
cd backend
python -m venv venv
source venv/bin/activate  # Linux/Mac
# venv\Scripts\activate   # Windows

pip install -r requirements.txt

# Настройте .env файл
cp .env.example .env

# Запустите миграции
alembic upgrade head

# Запустите бэкенд
uvicorn app.main:app --reload --port 8000

# В другом терминале запустите бота
python -m app.bot.runner
```

#### Frontend
```bash
cd frontend
npm install
npm run dev
```

## 🎨 Дизайн-система

### Цветовая палитра
| Название | Значение | Использование |
|----------|----------|---------------|
| `--bg-primary` | `#080808` | Основной фон |
| `--bg-secondary` | `#111111` | Вторичный фон |
| `--bg-card` | `#191919` | Карточки |
| `--accent-primary` | `#FFD400` | Основной акцент (жёлтый) |
| `--text-primary` | `#FFFFFF` | Основной текст |
| `--text-secondary` | `#999999` | Вторичный текст |
| `--border-color` | `#292929` | Разделители |

### Типографика
- **Шрифт**: System UI (`-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto...`)
- **Размеры**: `--font-size-xs` (11px) → `--font-size-3xl` (28px)
- **Веса**: 400 (normal) → 700 (bold)

### Компоненты
Все переиспользуемые компоненты находятся в `frontend/public/js/components/`:
- **Toast** - уведомления
- **Modal** - модальные окна / боттом шиты
- **Loading** - индикаторы загрузки

### Экраны
Экраны приложения в `frontend/public/js/screens/`:
- **HomeScreen** - Главная / Каталог с категориями
- **ProductScreen** - Карточка товара
- **CategoryScreen** - Товары по категории
- **SearchScreen** - Поиск товаров
- **SettingsScreen** - Настройки пользователя
- **ProfileScreen** - Профиль пользователя
- **FormsScreen** - Формы с валидацией

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/webapp` - Авторизация через Telegram Web App
- `GET /api/auth/me` - Текущий пользователь
- `POST /api/auth/refresh` - Обновление токена

### Categories
- `GET /api/categories` - Список категорий
- `GET /api/categories/{id}` - Категория по ID
- `GET /api/categories/slug/{slug}` - Категория по слагу

### Products
- `GET /api/products` - Список товаров (с пагинацией, фильтрами)
- `GET /api/products/featured` - Рекомендуемые товары
- `GET /api/products/{id}` - Товар по ID
- `GET /api/products/slug/{slug}` - Товар по слагу

### Settings
- `GET /api/settings` - Настройки пользователя
- `PATCH /api/settings` - Обновление настроек

## 🤖 Telegram Bot

Бот построен на **aiogram 3.x** с поддержкой:
- Web App кнопки для запуска Mini App
- Middleware для автоматического создания/обновления пользователей
- Обработчики команд: `/start`, `/menu`
- Callback queries для навигации

### Команды бота
- `/start` - Приветствие + кнопка открытия Mini App
- `/menu` - Главное меню

## 📱 Telegram Web App Integration

Приложение использует Telegram Web App SDK:
- Автоматическая авторизация через `initData`
- Поддержка тёмной/светлой темы Telegram
- Safe Area вставки для notch/Dynamic Island
- Тактильная обратная связь (HapticFeedback)
- MainButton, BackButton, SettingsButton
- Расшаривание контента через нативный Share API

## 🗄 База данных

### Миграции (Alembic)
```bash
# Создать новую миграцию
alembic revision --autogenerate -m "description"

# Применить миграции
alembic upgrade head

# Откатить миграцию
alembic downgrade -1
```

### Основные таблицы
- `users` - Пользователи Telegram
- `user_settings` - Настройки пользователей
- `categories` - Категории товаров
- `products` - Товары

## 🧪 Тестирование

```bash
# Backend тесты
cd backend
pytest

# Frontend линтинг
cd frontend
npm run lint  # если настроен
```

## 📦 Сборка для продакшена

### Frontend
```bash
cd frontend
npm run build
# Результат в frontend/dist/
```

### Backend
```bash
cd backend
# Используйте gunicorn для продакшена
gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000
```

### Docker Production
```bash
docker-compose -f docker-compose.yml -f docker-compose.prod.yml up -d --build
```

## 🔐 Безопасность

- Валидация Telegram `initData` через HMAC-SHA256
- JWT токены для сессий
- CORS настройка
- SQL-инъекции предотвращены через SQLAlchemy ORM
- Rate limiting (рекомендуется добавить для продакшена)

## 📝 Лицензия

MIT License

## 🤝 Вклад в проект

1. Fork репозитория
2. Создайте feature ветку (`git checkout -b feature/amazing-feature`)
3. Commit изменения (`git commit -m 'Add amazing feature'`)
4. Push в ветку (`git push origin feature/amazing-feature`)
5. Откройте Pull Request