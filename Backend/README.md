# DineFlow Backend

**NestJS + TypeORM + PostgreSQL (Neon) + Socket.io**

## Setup (pehli dafa)

1. **Neon database**: [neon.tech](https://neon.tech) pe free account banayein → New Project → **Connection string** copy karein.
2. `.env.example` ki copy banayein aur naam `.env` rakhein. `DATABASE_URL` mein Neon wali string paste karein.
3. Terminal (Backend folder) mein:
   ```bash
   npm install
   npm run start:dev
   ```
   Pehli dafa saari tables khud ban jayengi aur demo data daal diya jayega.
4. Check: browser mein `http://localhost:4000/api` → `"database": "up"`

Frontend (`frontend/.env.local`): `NEXT_PUBLIC_API_URL=http://localhost:4000/api`

## Commands

| Command | Kaam |
|---|---|
| `npm run start:dev` | Development server (auto reload) |
| `npm run build` + `npm run start:prod` | Production |
| `npm run seed` | Database ko demo data se reset |
| `npm run typecheck` | TypeScript check |

## Folder structure

```
src/
  main.ts                  app start (port, CORS, /api prefix)
  app.module.ts            saare modules + database connection
  entities/                har table ki ek file (restaurant, menu-item, order ...)
  common/                  collections list, sanitizer, auth guard, decorators
  modules/
    crud/                  har resource ki CRUD (generic REST)
    sync/                  admin panel: bootstrap, sync, reset, import
    auth/                  login (team + staff PIN), JWT
    orders/                customer order place, kitchen live orders, status
    restaurants/           public QR menu, restaurant summary
    ai/                    AI Business Advisor + Voice agent chat
    settings/              platform / AI / profile settings
    realtime/              Socket.io (live orders)
    seed/                  demo data
  seed/data/               demo data (frontend wala same)
```

## API (base: `http://localhost:4000/api`)

### CRUD — har resource
`restaurants, categories, items, tables, staff, discounts, orders, reservations, stock, riders, deliveries, plans, invoices, gateways, transactions, themes, templates, games, agreements, tickets, announcements, notifications, team, logs`

| Method | Route | Kaam |
|---|---|---|
| GET | `/:resource?restaurantId=&search=&limit=&offset=` | List |
| GET | `/:resource/:id` | Ek record |
| POST | `/:resource` | Create |
| PATCH / PUT | `/:resource/:id` | Update |
| DELETE | `/:resource/:id` | Delete (restaurant delete → us ka saara data bhi) |

### Admin panel
| Method | Route | Kaam |
|---|---|---|
| GET | `/bootstrap` | Saara data ek saath |
| POST | `/sync` | `{ upserts, deletes, sections }` — batch changes (transaction) |
| POST | `/reset` | Demo data wapas |
| POST | `/import` | Backup JSON se restore |
| GET/PUT | `/settings/:key` | `settings`, `ai`, `profile` |

### Customer / Kitchen / Staff
| Method | Route | Kaam |
|---|---|---|
| GET | `/restaurants/menu/:slug?table=T-01` | QR scan ke baad menu + theme |
| POST | `/orders/place` | `{ restaurantId, table, items, total, seating }` |
| GET | `/orders/live?restaurantId=` | Kitchen display ke active orders |
| PATCH | `/orders/:id/status` | `{ status }` accept → preparing → ready → served |
| PATCH | `/orders/:id/payment` | `{ payment }` |
| GET | `/restaurants/:id/summary` | Aaj ki sales, counts |

### Auth
| Method | Route | Body |
|---|---|---|
| POST | `/auth/login` | `{ email, password }` — demo password: `dineflow123` |
| POST | `/auth/staff-login` | `{ restaurantId, pin }` |
| GET | `/auth/me` | Bearer token |
| POST | `/auth/change-password` | `{ teamMemberId, currentPassword, newPassword }` |

`AUTH_ENABLED=true` karne pe saare routes (public ke ilawa) token maangenge.

### AI
| Method | Route | Body |
|---|---|---|
| POST | `/ai/advisor` | `{ restaurantId, question }` |
| POST | `/ai/chat` | `{ message, history?, restaurantId? }` |

### Socket.io (`ws://localhost:4000`)
- emit `join` → `{ restaurantId }` ya `{ admin: true }`
- events: `order:new`, `order:updated`, `db:changed`
