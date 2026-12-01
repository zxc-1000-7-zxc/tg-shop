# 🚀 Деплой на Railway — Пошаговая инструкция

## 📋 Что будет развернуто

| Сервис | Описание | URL |
|--------|----------|-----|
| **Frontend** | Статический сайт (nginx + Vite build) | `https://xxx.up.railway.app` |
| **Backend API** | FastAPI + SQLAlchemy | `https://xxx.up.railway.app/api` |
| **Bot** | aiogram 3.x (webhook mode) | `https://xxx.up.railway.app/bot/webhook` |
| **Database** | MySQL 8 (Railway managed) | Внутренний доступ |

---

## 🎯 Шаг 1: Подготовка репозитория

```bash
cd /Users/anneverovskij/Desktop/projects/tg-bot-123123123

# 1. Инициализируй git (если ещё не сделано)
git init

# 2. Добавь все файлы
git add .

# 3. Создай коммит
git commit -m "Initial commit: TG Mini App ready for Railway deploy"

# 4. Создай репозиторий на GitHub.com
#    https://github.com/new → назови `tg-mini-app` → Public/Private

# 5. Подключи remote и загрузи
git remote add origin https://github.com/ТВОЙ_ЮЗЕРНЕЙМ/tg-mini-app.git
git branch -M main
git push -u origin main
```

---

## 🎯 Шаг 2: Создание проекта на Railway

1. Зайди на **[railway.app](https://railway.app)** → войди через GitHub
2. Нажми **"New Project"** → **"Deploy from GitHub repo"**
3. Выбери свой репозиторий `tg-mini-app` → **"Deploy Now"**

Railway автоматически определит `docker-compose.yml` и создаст сервисы.

---

## 🎯 Шаг 3: Добавление базы данных MySQL

В проекте Railway:

1. Нажми **"+ New"** → **"Database"** → **"MySQL"**
2. Railway создаст сервис `mysql` и выдаст переменные окружения:
   - `MYSQLHOST`
   - `MYSQLPORT` (обычно 3306)
   - `MYSQLUSER`
   - `MYSQLPASSWORD`
   - `MYSQLDATABASE` (обычно `railway`)

> ⚠️ **Важно**: Railway НЕ показывает эти переменные в UI сразу. Перейди в сервис `mysql` → **Variables** → скопируй значения.

---

## 🎯 Шаг 4: Настройка сервисов (3 отдельных сервиса)

В Railway создай **3 сервиса** из одного репозитория:

### Сервис 1: Backend API
- **Name**: `backend`
- **Root Directory**: `/`
- **Dockerfile Path**: `backend/Dockerfile.prod`
- **Start Command**: `gunicorn app.main:app -w 4 -k uvicorn.workers.UvicornWorker --bind 0.0.0.0:8000 --timeout 120`

**Variables** (вкладка Variables):
```env
APP_ENV=production
APP_DEBUG=false
BOT_TOKEN=твой_токен_от_BotFather
BOT_USERNAME=твой_бот_username
SECRET_KEY=сгенерируй_случайную_строку_32+_символа
BOT_WEBHOOK_SECRET=сгенерируй_ещё_одну_строку
# DB переменные подхватятся автоматически от MySQL сервиса
# CORS_ORIGINS будет установлен автоматически
```

### Сервис 2: Frontend
- **Name**: `frontend`
- **Root Directory**: `/`
- **Dockerfile Path**: `frontend/Dockerfile.prod`
- **Start Command**: (пусто, nginx стартует сам)

**Variables**:
```env
VITE_API_URL=https://${{RAILWAY_PUBLIC_DOMAIN}}/api
```

### Сервис 3: Bot
- **Name**: `bot`
- **Root Directory**: `/`
- **Dockerfile Path**: `backend/Dockerfile.prod`
- **Start Command**: `python -m app.bot.runner`

**Variables** (те же, что у backend):
```env
APP_ENV=production
APP_DEBUG=false
BOT_TOKEN=твой_токен_от_BotFather
BOT_USERNAME=твой_бот_username
SECRET_KEY=та_же_строка_что_у_backend
BOT_WEBHOOK_SECRET=та_же_строка_что_у_backend
```

---

## 🎯 Шаг 5: Настройка домена и CORS

1. В сервисе **frontend** → **Settings** → **Domains** → **"Generate Domain"**
   - Получишь URL вида: `https://tg-mini-app-production.up.railway.app`

2. Скопируй этот домен и добавь в Variables **backend**:
   ```env
   WEBAPP_PUBLIC_URL=https://твой-домен.up.railway.app
   CORS_ORIGINS=["https://твой-домен.up.railway.app"]
   ```

3. То же самое добавь в Variables **bot**.

4. Перезадеплой backend и bot (кнопка **Redeploy**).

---

## 🎯 Шаг 6: Установка вебхука для бота

После того как все сервисы задеплоились и у frontend есть публичный домен:

### Вариант А: Через API (одна команда)
```bash
# Замени на свой домен
DOMAIN="твой-домен.up.railway.app"
BOT_TOKEN="твой_токен"

curl -X POST "https://api.telegram.org/bot9041768525:AAEimTekNpzBT1xu-3QBnjrYtcdVaAIQFSA/setWebhook?url=https://frontend-production-0b8d0890.up.railway.app/bot/webhook&secret_token=izuFrw7ndH0opsh0lZIFKj4PS77uGeTV&drop_pending_updates=true"
```

### Вариант Б: Через эндпоинт backend
```bash
curl -X POST "https://твой-домен.up.railway.app/bot/set-webhook"
```

### Проверить вебхук:
```bash
curl "https://api.telegram.org/bot$BOT_TOKEN/getWebhookInfo"
```
Должен вернуть `"url": "https://твой-домен.up.railway.app/bot/webhook"`

---

## 🎯 Шаг 7: Настройка бота в @BotFather

1. Открой @BotFather в Telegram
2. `/mybots` → выбери своего бота
3. **Bot Settings** → **Menu Button** → **Configure Menu Button**
   - Введи URL: `https://твой-домен.up.railway.app`
   - Название: `🛍 Открыть каталог`

Теперь у пользователей в чате с ботом будет кнопка **"Открыть каталог"**, запускающая Mini App.

---

## 🎯 Шаг 8: Проверка

1. Открой `https://твой-домен.up.railway.app` — должен открыться Mini App
2. Открой `https://твой-домен.up.railway.app/docs` — Swagger UI
3. Напиши боту `/start` — должна прийти приветственная кнопка
4. Нажми кнопку — Mini App откроется внутри Telegram

---

## 🔧 Полезные команды

### Логи
```bash
# Установи Railway CLI
npm i -g @railway/cli
railway login

# Логи backend
railway logs -s backend

# Логи bot
railway logs -s bot
```

### Переменные окружения (CLI)
```bash
railway variables -s backend
railway variables -s bot
```

### Перезадеплой
```bash
railway up -s backend
railway up -s frontend
railway up -s bot
```

### Подключение к БД
```bash
railway connect mysql
# Или используй любой MySQL клиент с данными из Variables
```

---

## 💰 Стоимость на Railway

| Ресурс | Бесплатный лимит |
|--------|------------------|
| **CPU/RAM** | 500 часов/мес (хватает на 24/7 небольшого приложения) |
| **MySQL** | 1 GB存储, 1 GB RAM |
| **Bandwidth** | 100 GB/мес |
| **Дополнительно** | $5 кредит каждый месяц |

Для продакшена с трафиком — подключи карту ($5/мес покроет почти всё).

---

## 🐛 Типичные проблемы и решения

### "Bot token not configured"
- Проверь, что `BOT_TOKEN` добавлен в Variables у **backend** И **bot**
- Перезадеплой сервисы после добавления переменных

### CORS ошибки
- Проверь `CORS_ORIGINS` в backend — должен быть точно `["https://твой-домен.up.railway.app"]`
- Без слеша в конце!

### Вебхук не работает
1. Проверь `getWebhookInfo` — url должен быть правильным
2. Проверь логи bot сервиса: `railway logs -s bot`
3. Убедись, что `BOT_WEBHOOK_SECRET` совпадает везде

### База данных не подключается
- Убедись, что MySQL сервис запущен (зелёная точка)
- Переменные `MYSQLHOST`, `MYSQLPORT` и т.д. подхватываются автоматически через Docker networking

### Mini App не открывается в Telegram
- Проверь, что в @BotFather настроен Menu Button с правильным URL
- URL должен быть `https://` (не `http://`)

---

## 📝 Чек-лист перед запуском

- [ ] Репозиторий загружен на GitHub
- [ ] Railway проект создан
- [ ] MySQL база добавлена
- [ ] 3 сервиса созданы (backend, frontend, bot)
- [ ] Все Variables заполнены
- [ ] Домен сгенерирован для frontend
- [ ] CORS_ORIGINS и WEBAPP_PUBLIC_URL обновлены
- [ ] Вебхук установлен
- [ ] Menu Button настроен в BotFather
- [ ] Приложение открывается и работает

---

## 🆘 Нужна помощь?

1. **Логи**: `railway logs -s backend` / `railway logs -s bot`
2. **Railway Docs**: https://docs.railway.app
3. **Telegram Bot API**: https://core.telegram.org/bots/api
4. **Telegram Web Apps**: https://core.telegram.org/bots/webapps

---

**Готово!** 🎉 Твой Telegram Mini App теперь работает в продакшене на Railway.