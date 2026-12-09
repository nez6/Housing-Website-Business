# Launch checklist: Vercel + Neon + Stripe

Do everything in Stripe **test mode** first, then repeat the Stripe steps in live mode.

## 1. Database (Neon)
1. Create a project at neon.tech. Copy the **pooled** connection string (it contains `-pooler`).
2. `prisma/schema.prisma` is already set to `provider = "postgresql"`.
3. Put both Neon URLs in Vercel (the Neon integration does this) and locally with `npx vercel env pull .env`:
   `DATABASE_URL` (pooled, has `-pooler`) and `DATABASE_URL_UNPOOLED` (direct).
   Tables are created by `prisma migrate deploy`, which runs on every Vercel build. To run it yourself: `npx prisma migrate deploy`.
   If you already created the tables with `prisma db push`, mark the first migration as done once: `npx prisma migrate resolve --applied 0_init`.
   (Local dev then uses Neon too. Create a separate Neon branch for development so test data stays out of production.)

## 2. Stripe (dashboard.stripe.com)
Create these Prices. The amounts must match `src/lib/products.ts` and `offers.ts`.

| Env var | Type | Amount |
|---|---|---|
| STRIPE_PRICE_BUDGET | Recurring, monthly | $9 |
| STRIPE_PRICE_HOME | Recurring, monthly | $9 |
| STRIPE_PRICE_MARKETS | Recurring, monthly | $19 |
| STRIPE_PRICE_BUSINESS | Recurring, monthly | $24 |
| STRIPE_PRICE_HOUSE | Recurring, monthly | $29 |
| STRIPE_PRICE_COURSE | Recurring, monthly | $125 |
| STRIPE_PRICE_LIFETIME | One-time | $2,000 |
| STRIPE_PRICE_PROGRAM | One-time | $6,000 |

Then:
- Copy the secret key into `STRIPE_SECRET_KEY`.
- Settings → Billing → Customer portal: turn it on (needed for "Manage billing" and cancellations).
- After the site is deployed, add a webhook endpoint at `https://YOUR-DOMAIN/api/stripe/webhook` with these events:
  `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`,
  `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `charge.refunded`.
  Copy its signing secret into `STRIPE_WEBHOOK_SECRET`.

## 3. Hosting (Vercel)
1. Push this project to GitHub (it is not committed yet).
2. In Vercel, import the repo. If the repo root is the parent folder, set **Root Directory** to `the-future-house-hackers`.
3. Add environment variables (Production):
   `DATABASE_URL`, `AUTH_SECRET` (new: `openssl rand -base64 32`), `APP_URL` (your https domain, no trailing slash),
   all `STRIPE_*` values above, `FRED_API_KEY` (free), `COMMUNITY_URL`, `COACHING_URL`, `SESSION_URL`.
   Do **not** set `DEV_UNLOCK_ALL` (it is ignored in production anyway).
4. Deploy, then connect your domain and update `APP_URL` to it.

## 4. Test before real money
- Buy each thing with test card `4242 4242 4242 4242`: a tool, the course, the Founders Deal, the Program.
- Confirm access unlocks after the webhook, "Manage billing" works, and canceling removes access.
- Refund a test Founders purchase in Stripe and confirm the seat count goes back up.
- Upload a receipt in the House Hacking Business tool and open it.

## 5. Before taking real payments
- Publish a refund policy and terms of service, and link them at checkout.
- Have an attorney review the copy, results claims and the course content (see the disclaimers).
- Add real testimonials, or leave the illustrative case study clearly labeled.
- Repeat the Stripe steps in live mode (new keys, new Prices, new webhook secret) and update Vercel's env vars.
