# Alerting & Notification Platform (MVP)

## Setup
- Node.js 18+ required
- Install deps: `npm install`
- Dev: `npm run dev`
- Build: `npm run build` then `npm start`

## API Overview
- Admin: /api/admin/alerts (CRUD, filters)
- User: /api/user/alerts (list), /read, /unread, /snooze
- Reminders: /api/reminders/trigger (simulate)
- Analytics: /api/analytics

Data is stored in-memory for demo.
