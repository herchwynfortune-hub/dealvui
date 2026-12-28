# DealVui

A Groupon-style daily-deals marketplace for Vietnam. Next.js (App Router) + React + TypeScript + Tailwind + Supabase (Postgres/Auth/Storage), with VNPay for checkout.

Brand assets (logo, fonts, colours) come from `dealvui-brand-kit/` — see its `README.md` for the full usage rules before touching any logo, icon, or colour.

## What's built

- Customer flow: browse/search deals by city & category, deal detail, cart, VNPay checkout, voucher wallet (QR codes), order history.
- Merchant flow: onboarding, deal CRUD (goes to admin review), voucher redemption (code entry + camera QR scan), payout requests.
- Admin flow: approve/reject merchants and deals, manage cities/categories, view all orders, mark payout requests paid.
- Roles (`customer` / `merchant` / `admin`) enforced by Postgres Row Level Security — not just UI checks.

## What you need before this runs for real

1. **A Supabase project.** Create one at [supabase.com](https://supabase.com), then:
   ```bash
   npx supabase login
   npx supabase link --project-ref <your-project-ref>
   npx supabase db push
   ```
   This applies everything in `supabase/migrations/` (schema, RLS policies, the payment-confirmation function, storage bucket).

2. **Env vars.** Copy `.env.local.example` to `.env.local` and fill in:
   - `NEXT_PUBLIC_SUPABASE_URL` / `NEXT_PUBLIC_SUPABASE_ANON_KEY` / `SUPABASE_SERVICE_ROLE_KEY` — from your Supabase project's Settings → API.
   - `VNPAY_TMN_CODE` / `VNPAY_HASH_SECRET` — from a VNPay merchant account. Register a **sandbox** account first at https://sandbox.vnpayment.vn to test before going live; going live requires VNPay's own business approval process, which only the business owner can complete.

3. **A tunnel for local testing of payments.** VNPay's servers call your `/api/vnpay/ipn` route directly — they can't reach `localhost`. For local dev:
   ```bash
   npx ngrok http 3000
   ```
   Then register `<tunnel-url>/api/vnpay/ipn` as the IPN URL in the VNPay sandbox merchant portal, and set `VNPAY_RETURN_URL=<tunnel-url>/checkout/return` in `.env.local`.

4. **At least one admin account.** Sign up normally (customer or merchant — signup can never create an admin), then in the Supabase SQL editor run:
   ```sql
   update profiles set role = 'admin' where id = '<the user''s auth.users id>';
   ```
   Without an admin, merchants and deals can never be approved.

## Running it

`.env.local` must exist with at least `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` set before `npm run dev` or `npm run build` will even start — the whole app is backed by Supabase auth, so there's no meaningful "no backend" mode to fall back to.

```bash
npm install
npm run dev
```

## What this app deliberately does NOT do

- **Move money automatically.** VNPay handles the actual payment; this app only reads VNPay's payment confirmation (the IPN webhook) and issues vouchers in response. Merchant payouts are a manual admin "mark as paid" status flip — the admin transfers the money themselves via their own bank or VNPay dashboard, then records it here.
- **Handle VNPay business registration.** Getting a production VNPay merchant account (as opposed to the free sandbox) is a business process only the account owner can complete with VNPay directly.
