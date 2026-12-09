# The Future House Hackers

Five subscription mini-apps in one Next.js app:

| Product | Route | What it is |
|---|---|---|
| Get The House | `/app/house` | Staged pipeline from first offer to closing (from the planning sheet) |
| Home Manager | `/app/home` | Chores, maintenance and a have/want home catalog |
| Budget Planner | `/app/budget` | Income, expenses, savings and category limits |
| House Hacking Business | `/app/business` | Home cost tracking, receipts, rent income and an auto-built Schedule E tax sheet |
| Market Analytics | `/app/markets` | FRED data: macro, personal finance, and a state-by-state buy/invest ranking |

Each product is its own Stripe subscription. Access is gated per product in `src/lib/entitlements.ts`.

## Run locally (Node 20+)

```
npm install
cp .env.example .env      # set AUTH_SECRET (openssl rand -base64 32)
npx prisma db push
npm run dev
```

Set `DEV_UNLOCK_ALL="true"` in `.env` to use all three apps without Stripe.

## Stripe setup

Prices shown on the site come from `price` in `src/lib/products.ts` (USD per month). Change them there, and create the matching Stripe Price so what people see is what they are charged.

1. In the Stripe dashboard, create five recurring Prices (one per product) and put their IDs in `STRIPE_PRICE_HOUSE`, `STRIPE_PRICE_HOME`, `STRIPE_PRICE_BUDGET`, `STRIPE_PRICE_MARKETS`, `STRIPE_PRICE_BUSINESS`. Set `STRIPE_SECRET_KEY`.
2. Add a webhook endpoint at `{APP_URL}/api/stripe/webhook` for `customer.subscription.created`, `.updated` and `.deleted`, plus `invoice.paid` and `invoice.payment_failed` (these fill the admin payments view). Put its signing secret in `STRIPE_WEBHOOK_SECRET`.
3. Locally: `stripe listen --forward-to localhost:3000/api/stripe/webhook`.
4. Enable the Customer Portal in Stripe settings so "Manage billing" works.
5. Automatic collection: subscriptions charge the saved card every month on their own. In Stripe, open Settings → Billing → Revenue recovery and turn on Smart Retries and the failed-payment emails. While Stripe retries, the subscription is `past_due`: the customer keeps access and sees an "update your card" banner. If every retry fails, Stripe cancels it and access ends.

## Admin (`/app/admin`)

Put your login email in `ADMIN_EMAILS`. The admin area shows monthly recurring revenue, money collected, failed payments, each customer's plans and every charge. **Sync from Stripe** pulls in payments made before the webhook was recording (run it once after deploying). `/app/admin/savings` holds the high-yield savings accounts the Budget Planner's finder ranks. Check each rate on the bank's site and click **Still correct**; rates older than 30 days are flagged.

## One-time offers

| Offer | Price | Unlocks |
|---|---|---|
| Everything, once (`lifetime`) | $2,000 | All five tools, permanently |
| The House Hacker Program (`program`) | $6,000 | Everything above, plus the members-only Program area (`/app/program`): 12-month roadmap, community and coaching links |

Prices live in `src/lib/offers.ts`. Create each as a **one-time** Price in Stripe and put the IDs in `STRIPE_PRICE_LIFETIME` / `STRIPE_PRICE_PROGRAM`. Set `COMMUNITY_URL` and `COACHING_URL` for Program members. Access is granted by the webhook only after Stripe reports the payment as paid, and a full refund revokes it (add `checkout.session.completed`, `checkout.session.async_payment_succeeded` and `charge.refunded` to the webhook events).

## Before launch

- Write your refund policy and terms of service, and link them at checkout.

- Receipts are stored on local disk in `uploads/`. Move them to S3-compatible storage (with encryption) before hosting for real users.

- Switch `prisma/schema.prisma` to `postgresql` and use a hosted database (SQLite is for local development only).
- Have a real estate attorney review the copy and disclaimers.

## Money & taxes (`/app/money`)

Bank feeds, a life P&L, a full-year Form 1040 estimate and a ranked next-steps list. Included with the Budget Planner or the House Hacking Business.

- **Connect banks:** Plaid (`PLAID_CLIENT_ID`, `PLAID_SECRET`, `PLAID_ENV`), or upload any bank's CSV export. Access tokens are AES-256-GCM encrypted with `TOKEN_ENCRYPTION_KEY`, and they never reach the browser.
- **Review:** `/app/money/transactions`. Your rules run first, then Plaid's categories and keyword matching. Confirmed transactions post into `BudgetItem`, `Expense`/`RentIncome` (Schedule E) or Schedule C, so the existing tools fill in on their own.
- **Taxes:** `/app/money/tax`. Engine in `src/lib/tax1040.ts`; IRS figures live in `TABLES`, so add each new year there every November.

### Security notes
- `npm run dev` binds to 127.0.0.1, so the app isn't reachable from your network.
- Security headers and CSP are in `next.config.ts`. Login is rate limited (`src/lib/rate-limit.ts`, in memory: use Redis once there's more than one server).
- `.env` and `prisma/dev.db` hold secrets and financial data. Keep them `chmod 600`, keep FileVault on, and never commit them.
