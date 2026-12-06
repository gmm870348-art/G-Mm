# Sajid Trading — Member Portal & Transparent DEMO Dashboard

A responsive, mobile-first React + TypeScript + Tailwind CSS application backed by **Firebase Authentication** and **Cloud Firestore**. Combines Registration, Login, User Dashboard, all 12 Service Modules, Mobile Bottom Navigation, Desktop Sidebar Layout, and a role-gated Admin Console in one project.

## Important Financial Safety Disclaimer

- **All wallet balances (`Today Balance`, `Invested Balance`) are strictly labeled `DEMO`.**
- New user accounts always initialize at `PKR 0.00 DEMO` (enforced inside `firestore.rules`).
- Deposit and withdrawal pages do **not** process real money, accept real bank credentials, confirm live payments, or promise real payouts. They submit `pending_demo` requests (`isDemo: true`) strictly for administrator review and sandbox testing.
- Plans (`My Plan`), checklist items (`Task`), team codes (`My Team`), and `Commission` contain **zero guaranteed returns, fake profits, or deceptive referral payouts**.
- Do not enable real deposits or withdrawals until you integrate a legally authorized payment provider and satisfy applicable local financial, KYC/AML, and tax regulations.

---

## Features & Modules

- **Page 1 — Registration & Login (Dark Navy, Gold & Cyan)**:
  - Circular company logo, segmented **Login / Register** tabs, Username, Mobile Number, Email Address, Password with show/hide toggle, optional Sponsor Invite Code, Terms & Conditions checkbox with full modal viewer, Golden **Create Account / Sign In** CTA, Forgot Password link, and instant **Continue with Google** (`signInWithPopup`).
  - Automatic transition to the User Dashboard upon verified login and profile creation.
- **Page 2 — User Dashboard (Light Cream & Dark Pine Green)**:
  - Dark green wallet summary card displaying **Today Balance (DEMO)** and **Invested Balance (DEMO)**.
  - Three large colorful action buttons: **Deposit**, **Withdraw**, **Task**.
  - **Our Services** — 12 colorful square service cards, all linked to working views:
    1. `Deposit History`
    2. `Withdraw History`
    3. `My Plan`
    4. `My Team`
    5. `Commission`
    6. `Task`
    7. `Transactions`
    8. `FBR`
    9. `App`
    10. `Channel`
    11. `Admin`
    12. `Logout`
  - **Mobile Bottom Navigation**: `Home`, `Deposit`, `Task`, `Withdraw`, `Team`.
  - **Desktop Layout**: Persistent dark green sidebar + 3-zone top bar + multi-column workspace.

---

## Firebase Setup Instructions

This workspace is already provisioned with:
- **Firebase Project ID**: `gen-lang-client-0221491302`
- **Firestore Database ID**: `ai-studio-d5f3aca5-e7c9-4ac4-a001-b1ff73fb418d`
- **Config File**: `firebase-applet-config.json` (imported by `src/lib/firebase.ts`)
- **Security Rules**: `firestore.rules` (validated with `@firebase/eslint-plugin-security-rules` and deployed)

### 1. Authentication Providers

- **Google Sign-In** is enabled automatically and works right away.
- **Email/Password Sign-In** (required if using the Registration/Login form directly without Google):
  1. Open the [Firebase Auth Sign-in Method Console](https://console.firebase.google.com/project/gen-lang-client-0221491302/authentication/providers).
  2. Click **Add new provider** &rarr; **Email/Password**.
  3. Toggle **Enable** on and click **Save**.
  4. New Email/Password sign-ups receive a verification email because `firestore.rules` enforces `request.auth.token.email_verified == true` on all writes.

### 2. Authorized Domains

When hosting on a custom domain, add your domain under:
**Firebase Console &rarr; Authentication &rarr; Settings &rarr; Authorized domains**.

### 3. Admin Authorization (RBAC)

- Admin access is checked strictly on the server via `firestore.rules`:
  - The bootstrapped project admin email (`gmm870348@gmail.com`, verified email required).
  - Any user whose UID has a document in `/admins/{uid}`.
- To grant or revoke another admin inside the app: sign in as an admin, open **Admin &rarr; Users & Roles**, and click **Make Admin** or **Revoke**.
- Alternatively, create a document manually in Firestore at `/admins/<TARGET_UID>` with fields `uid`, `email`, `grantedBy`, and `createdAt` (Timestamp).

### 4. Reviewing & Updating Firestore Rules

Please review and harden `firestore.rules` carefully before sharing this application broadly.

- Schema blueprint: `firebase-blueprint.json`
- Security invariants & Dirty Dozen attack checklist: `security_spec.md` and `firestore.rules.test.ts`
- Lint rules locally:
  ```bash
  npx eslint firestore.rules
  ```
- Deploy updated rules with the Firebase CLI:
  ```bash
  npm install -g firebase-tools
  firebase login
  firebase use gen-lang-client-0221491302
  firebase deploy --only firestore:rules
  ```

---

## Local Development & Deployment

### Run Locally
```bash
npm install
npm run dev
```
The app runs at `http://localhost:3000`.

### Type-Check & Build for Production
```bash
npm run lint
npm run build
```
The compiled static bundle is output to `dist/`.

### Deploy to Firebase Hosting (Optional)
```bash
firebase init hosting
# Choose "dist" as the public directory and "Yes" for single-page app rewrites
npm run build
firebase deploy --only hosting
```

You can also deploy the `dist/` folder to Cloud Run, Vercel, Netlify, or Cloudflare Pages—just remember to add your deployed hostname to Firebase Authentication's **Authorized domains**.
