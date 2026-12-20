# IronPeak Metals — Iron, Zinc & Steel E-Commerce Platform

A modern, responsive, full-stack industrial metals e-commerce platform exclusively built for selling and managing **three material categories**:

1. **Iron Materials** (Rods, Sheets, Bars, Pipes, Plates, Cast Iron, Angles)
2. **Zinc Materials** (Sheets, Ingots, Plates, Coils, Bars, Galvanized Zinc Sheets)
3. **Steel Materials** (Stainless Steel, Mild Steel, Rods, Sheets, Pipes, Plates, Angles, Channels)

---

## Tech Stack

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, React Router v6, Lucide Icons, Recharts
- **Authentication:** Firebase Authentication (Email/Password + Mobile Number login + `sendEmailVerification` + Password Reset + Custom Admin Role Claims)
- **Database:** Cloud Firestore (`users`, `products`, `categories`, `orders`, `cart`, `quotations`, `addresses`, `admin`, `messages`)
- **Storage:** Firebase Storage (product gallery image uploads with admin-only write rules)
- **Backend Logic:** Firebase Cloud Functions v2 (TypeScript) in `functions/`

---

## Key Features & Security Architecture

- **Simple Email & Mobile Sign In** — Customers register with Full Name, Mobile Number, Email Address, and Password (no SMS OTP required), and can sign in using either **Email + Password** or **Mobile Number + Password** (resolved securely server-side by the `resolveEmailByPhone` Cloud Function so user emails are never exposed publicly).
- **Email Verification** — Sends a real verification link (`sendEmailVerification`) after registration.
- **Tamper-Proof Checkout** — `createOrderFromCart` Cloud Function calculates prices, GST, freight, and decrements inventory atomically inside a Firestore transaction.
- **Strict Role-Based Access Control** — Separate `/admin/login` and `/admin` routes protected by Firebase custom claims (`admin == true`) plus verified `admin/{uid}` Firestore documents.
- **Bulk Quotation System** — Customers request quotes for bulk tonnage; admins approve or reject quotes with custom unit pricing and validity dates.
- **Google Maps & WhatsApp Desk** — Integrated dispatch yard map embed and direct WhatsApp sales desk contact button.

---

## 1. Local Installation

```bash
npm install
npm --prefix functions install
```

Copy `.env.example` to `.env` and fill in your Firebase project values:

```bash
cp .env.example .env
```

Start the frontend development server:

```bash
npm run dev
```

---

## 2. Firebase Project Setup (Required for Live Auth, OTP & Database)

1. Go to [Firebase Console](https://console.firebase.google.com/) and create a project (e.g., `ironpeak-metals`).
2. **Web App:** Register a Web App under Project Settings and copy its config keys into `.env`:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
3. **Authentication Providers:**
   - Enable **Email/Password**.
   - Enable **Phone** (real SMS OTP via Firebase reCAPTCHA).
   - Add your local/production domains under **Authentication → Settings → Authorized domains** (`localhost`, your production domain).
   - *(Optional during QA)* Add test phone numbers inside Firebase Console → Phone → "Phone numbers for testing" so you can test OTP without spending SMS quota.
4. **Cloud Firestore & Storage:**
   - Create a Cloud Firestore database in production mode.
   - Enable Firebase Storage.
5. **Action URL Templates:**
   - Under Authentication → Templates, configure Email Verification & Password Reset links to redirect to `https://<your-domain>/reset-password`.

---

## 3. Deploy Security Rules, Indexes & Cloud Functions

Install the Firebase CLI if needed and bind your project:

```bash
npm install -g firebase-tools
firebase login
cp .firebaserc.example .firebaserc   # or run: firebase use <your-firebase-project-id>
```

Set the one-time admin bootstrap secret (minimum 16 characters — never stored in frontend code):

```bash
firebase functions:secrets:set ADMIN_BOOTSTRAP_SECRET
```

Validate all deployment artifacts, rules, indexes, and builds:

```bash
npm run check:deploy
```

Deploy backend only (Firestore rules, indexes, Storage rules, Cloud Functions):

```bash
npm run deploy:backend
```

Or deploy the full stack (backend + frontend Hosting):

```bash
npm run deploy:all
```

After deployment, verify the Cloud Functions health check endpoint:

```bash
curl https://us-central1-<your-firebase-project-id>.cloudfunctions.net/health
```

> **Optional MSG91 / Twilio SMS Adapter:**
> Primary OTP verification uses Firebase Phone Authentication directly (zero SMS secrets needed). If you configure Twilio secrets (`TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM_NUMBER`), order confirmation, status updates, and quotation review notifications will also send transactional SMS alerts automatically via `functions/src/smsGateway.ts`.

---

## 4. Seed the Initial Iron, Zinc & Steel Catalog

1. In Firebase Console → **Project Settings → Service Accounts**, generate a private key JSON file.
2. Save it locally as `serviceAccountKey.json` at the project root (**git-ignored — never commit it**).
3. Export & seed directly into Cloud Firestore:

```bash
npm run seed:export
npm run seed
```

This seeds the 3 categories (`iron`, `zinc`, `steel`) and all 21 industrial metal product SKUs into Cloud Firestore.

---

## 5. Grant Administrator Access

Create an account normally via `/register` (or Email/Password in Firebase Console), then grant the `{ admin: true }` custom claim and create `admin/{uid}`:

```bash
npm run make-admin -- admin@ironpeakmetals.com
```

To revoke admin access later:

```bash
npm run make-admin -- admin@ironpeakmetals.com --revoke
```

Once granted, sign in through **`/admin/login`**.

---

## 6. Build & Deploy Frontend

Build production bundle:

```bash
npm run build
```

Deploy to **Firebase Hosting**:

```bash
firebase deploy --only hosting
```

Or deploy to **Vercel / Netlify**:
- Build command: `npm run build`
- Output directory: `dist`
- Add all `VITE_*` variables from `.env.example` to your hosting provider's environment settings.
- Configure SPA fallback rewrite to `/index.html`.

---

## Project Structure

```
ironpeak-metals/
├── public/images/              # Generated industrial Iron, Zinc & Steel photography
├── scripts/seedFirestore.ts    # Admin SDK catalog seeder
├── functions/
│   ├── src/index.ts            # Callable Cloud Functions (orders, phone lookup, quotes, admin)
│   └── src/smsGateway.ts       # Optional Twilio/MSG91 transactional SMS adapter
├── firestore.rules             # Strict RBAC security rules
├── firestore.indexes.json      # Composite indexes
├── storage.rules               # Admin-only image upload rules
└── src/
    ├── components/             # Navbar, Footer, ProductCard, QuoteModal, Route Guards
    ├── contexts/               # AuthContext, CartContext, CatalogContext, ToastContext
    ├── data/seedCatalog.ts     # Iron, Zinc & Steel reference catalog (21 SKUs)
    ├── lib/firebase.ts         # Modular Firebase SDK initialization
    └── pages/                  # Storefront, Auth/OTP, Dashboard & Admin pages
```
