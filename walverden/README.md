# Walverden Autos tracker — v1

A static front end (GitHub Pages, this folder) backed by Supabase (Postgres + auth).

## Pages

- `index.html` — public site: browse cars for sale (only stock marked `available`/`reserved`/`sold`
  — anything still `in_prep` is hidden), submit an enquiry or a buy request.
- `admin/index.html` — staff dashboard (login required, or a read-only demo — see below):
  inventory + stock intake (source, cost, intake date, prep status), enquiries inbox,
  sales log, tasks, expenses, recovery jobs, and a few headline stats. A car logged as
  `in_prep` tracks it from the day it arrives until it's flipped to `available` and goes live
  on the public site.

## Backend

Live project: **walverden** (Supabase org `washraf0202's Org`, ref `sbgxfrekswckfzdtjttl`,
region eu-west-2). Schema and row-level security policies are in `schema.sql` and have
already been applied. `assets/js/config.js` already has this project's URL and public
(publishable) key wired in — nothing to configure there.

## Remaining one-time step: create staff logins

There's no public sign-up page by design. To get into `/admin/` with full read/write access,
add a staff account in the Supabase dashboard: **Authentication > Users > Add user**
(email + password), for each person who needs admin access.

Until then, the **"View demo"** link on the login screen shows the dashboard read-only with
sample data (rows flagged `is_demo = true`) — no login needed. Every add/edit/delete control
is hidden in that mode.

## Notes / what's deliberately simple in v1

- "Buy" doesn't take payment — it submits a buy request that staff follow up on by phone/email.
  Wiring a payment provider (e.g. Stripe) is a natural next step once this is live.
- Car photos are linked by URL (`image_url`), not uploaded. Supabase Storage can be added
  later for direct image uploads from the admin dashboard.
- Any authenticated Supabase user can manage all data (single-garage app, no per-role
  permissions yet).
