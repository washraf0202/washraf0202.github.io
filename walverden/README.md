# Walverden Autos tracker — v1

A static front end (GitHub Pages, this folder) backed by Firebase (Firestore + Auth).

## Pages

- `index.html` — public site: browse cars for sale, submit an enquiry or a buy request.
- `admin/index.html` — staff dashboard (login required): inventory CRUD, enquiries inbox,
  sales log, tasks, expenses, and a few headline stats.

## Data model (Firestore collections)

- `cars` — make, model, year, price, mileage, description, image_url, status
  (`available` / `reserved` / `sold`), created_at
- `enquiries` — car_id, kind (`enquiry` / `buy_request`), name, email, phone, message,
  status (`new` / `contacted` / `closed`), created_at
- `sales` — car_id, customer_name, sale_price, sale_date, notes
- `tasks` — title, notes, due_date, done
- `expenses` — description, amount, category, expense_date

## One-time setup

1. Create a Firebase project at https://console.firebase.google.com.
2. In the project, enable **Firestore Database** (production mode) and enable the
   **Email/Password** sign-in provider under **Authentication > Sign-in method**.
3. Deploy `firestore.rules` (Firestore Database > Rules tab — paste its contents in, or
   use the Firebase CLI: `firebase deploy --only firestore:rules`).
4. Under **Authentication > Users**, add one staff account per person who needs admin
   access. There is no public sign-up — accounts are created by hand.
5. Under **Project settings > General > Your apps**, add a Web app and copy its config
   object into `assets/js/config.js` (`FIREBASE_CONFIG`).
6. Commit and push. The public page and admin dashboard both read `config.js` at load time.

## Notes / what's deliberately simple in v1

- "Buy" doesn't take payment — it submits a buy request that staff follow up on by phone/email.
  Wiring a payment provider (e.g. Stripe) is a natural next step once this is live.
- Car photos are linked by URL (`image_url`), not uploaded. Firebase Storage can be added
  later for direct image uploads from the admin dashboard.
- Any authenticated Firebase user can manage all data (single-garage app, no per-role
  permissions yet).
- Firestore has no relational joins, so enquiries/sales look up the car's name from the
  cars already loaded into the admin dashboard, rather than a server-side join.
