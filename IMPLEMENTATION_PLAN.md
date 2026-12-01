# Implementation Plan: Telegram Mini App "тест" (Python + aiogram)

## Project Structure
```
/Users/anneverovskij/Desktop/projects/tg-bot-123123123/
├── backend/                    # Python backend (FastAPI + aiogram)
│   ├── app/
│   │   ├── api/               # FastAPI routes for Mini App
│   │   │   ├── routes/
│   │   │   │   ├── products.py
│   │   │   │   ├── categories.py
│   │   │   │   ├── auth.py
│   │   │   │   └── settings.py
│   │   │   └── deps.py        # Dependencies
│   │   ├── bot/               # aiogram bot
│   │   │   ├── handlers/
│   │   │   │   ├── start.py
│   │   │   │   ├── menu.py
│   │   │   │   └── webapp.py
│   │   │   ├── middlewares/
│   │   │   │   └── auth.py
│   │   │   ├── keyboards/
│   │   │   │   └── inline.py
│   │   │   └── utils/
│   │   │       └── webapp.py  # WebApp init data validation
│   │   ├── core/
│   │   │   ├── config.py      # Settings
│   │   │   ├── database.py    # DB connection
│   │   │   └── security.py    # Telegram auth validation
│   │   ├── models/            # SQLAlchemy models
│   │   │   ├── product.py
│   │   │   ├── category.py
│   │   │   ├── user.py
│   │   │   └── settings.py
│   │   ├── schemas/           # Pydantic schemas
│   │   │   ├── product.py
│   │   │   ├── category.py
│   │   │   └── user.py
│   │   ├── services/          # Business logic
│   │   │   ├── product_service.py
│   │   │   └── category_service.py
│   │   └── main.py            # FastAPI app entry
│   ├── alembic/               # Migrations
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env.example
├── frontend/                   # Telegram Mini App (Vanilla JS + Vite)
│   ├── public/
│   │   ├── index.html         # Entry point
│   │   ├── css/
│   │   │   ├── variables.css  # CSS custom properties
│   │   │   ├── reset.css
│   │   │   ├── components.css
│   │   │   ├── screens.css
│   │   │   └── main.css
│   │   ├── js/
│   │   │   ├── app.js
│   │   │   ├── router.js
│   │   │   ├── api.js
│   │   │   ├── components/
│   │   │   ├── screens/
│   │   │   └── utils/
│   │   └── assets/
│   ├── package.json
│   ├── vite.config.js
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

## Implementation Steps

### Phase 1: Foundation & Setup
- **Step 1**: Create project structure & configuration files (docker-compose, backend requirements, frontend package.json)
- **Step 2**: Create CSS foundation (variables, reset, base styles)
- **Step 3**: Create main HTML entry point with Telegram Web App SDK integration

### Phase 2: Core Frontend Architecture
- **Step 4**: Implement client-side router (SPA navigation)
- **Step 5**: Create API service layer
- **Step 6**: Build reusable UI components (Button, Card, Input, Switch, Navigation, Header)

### Phase 3: Screens Implementation
- **Step 7**: Splash Screen
- **Step 8**: Main Page (Header, Category Navigation, Catalog Grid, Bottom Navigation)
- **Step 9**: Product Detail Page
- **Step 10**: Settings Screen
- **Step 11**: Forms Screen (with validation)

### Phase 4: Backend (Python + FastAPI + aiogram)
- **Step 12**: Backend project setup with FastAPI, SQLAlchemy, aiogram
- **Step 13**: Database models & migrations (alembic)
- **Step 14**: FastAPI routes for Mini App API (products, categories, auth, settings)
- **Step 15**: aiogram bot handlers (start, menu, webapp launch)
- **Step 16**: Telegram Web App authentication (validate initData)

### Phase 5: Integration & Polish
- **Step 17**: Connect frontend to backend API
- **Step 18**: Telegram Web App integration (theme, safe areas, haptic feedback)
- **Step 19**: Testing & bug fixes
- **Step 20**: Production build & deployment preparation

---

## Technical Decisions

1. **Frontend**: Vanilla JS + Vite (lightweight for Mini App)
2. **Routing**: Hash-based SPA router
3. **State**: Simple pub/sub event bus
4. **CSS**: CSS Custom Properties for theming
5. **Backend API**: FastAPI (async, OpenAPI docs)
6. **Bot**: aiogram 3.x (async, modern)
7. **Database**: MySQL 8 via Docker + SQLAlchemy 2.0 + Alembic
8. **Telegram Auth**: Validate `initData` HMAC-SHA256

---

## Color Palette (from spec)
```css
--bg-primary: #080808;
--bg-secondary: #111111;
--bg-card: #191919;
--accent-primary: #FFD400;
--text-secondary: #999999;
--text-primary: #FFFFFF;
--border-color: #292929;
```

---

## Current Step: Step 1 - Create project structure & configuration files