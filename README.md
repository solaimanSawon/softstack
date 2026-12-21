# SoftStack — Software Marketplace

**▶ Live Demo: [https://softstack-eight.vercel.app](https://softstack-eight.vercel.app)**

A professional software marketplace (AWS Marketplace-style) for Bangladeshi businesses: discover, compare and subscribe to ERP, e-commerce, healthcare, finance and productivity software — with seller listings, admin approval, free trials, invoices and 15% platform commission.

## Demo accounts

| Role   | Email                  | Password  |
| ------ | ---------------------- | --------- |
| Buyer  | buyer@softstack.app    | Demo@123  |
| Seller | seller@softstack.app   | Demo@123  |
| Admin  | admin@softstack.app    | Admin@123 |

The buyer starts with 2 subscriptions and invoices. The seller (SoftStack Studio) owns ClinicCare, DevBoard and Khoroch. One-click demo login buttons are on the sign-in dialog.

## Features

- **Marketplace home** — hero search, category tiles, featured / trending / new arrivals
- **Catalog** — search, category, price and rating filters, five sort orders
- **Product pages** — overview, features, monthly/yearly pricing plans (yearly = 10× monthly, two months free), reviews, vendor card, live demo links
- **Subscribe flow** — plan → checkout summary → active/trial subscription + printable invoice
- **My Subscriptions** — status, renewal date, cancel, invoice history with print
- **Reviews** — only subscribers can review; ratings update live
- **Seller Center** — product list, add/edit listing (goes to admin approval), sales stats, subscribers, net earnings after 15% commission
- **Admin** — approve/reject listings, all products and users, platform stats and commission earnings
- **Auth** — JWT + bcrypt, register as buyer or seller; guests can browse

The seed catalog lists 12 real products (BazarERP, SutaERP, ShebaERP, BazaarBD, CodePath, StreamBD, FoodFleet, ClinicCare, DevBoard, Khoroch, CollabBoard, Bondhu Porikkha) with live demo links, from vendors Pirthe Labs, SoftStack Studio, Dhaka Cloud Works and NexaSoft BD.

## Run locally

```bash
npm install --include=dev
npm run build
npm start          # http://localhost:3000
```

On Windows, double-click `start.bat`. For frontend development: `npm run dev` (Vite) plus `npm start` for the API.

## Test

```bash
npm test           # smoke tests: auth, catalog filters, subscribe + invoice,
                   # review gate, seller submit, admin approve, cancel
```

## Stack & deployment

React 19 + Vite frontend, Express 5 API, JWT auth, JSON-file data store (`server/data.json`, seeded on first run, gitignored). Vercel-ready via `api/index.js` + `vercel.json` (data file moves to `/tmp` on Vercel); `render.yaml` included for Render. Note: on free serverless hosting the JSON data is not permanent — redeploys reset to the demo seed. For production, move the store to PostgreSQL (e.g. Neon).
