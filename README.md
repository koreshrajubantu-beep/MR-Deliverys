# MR Deliverys — Firebase production starter

A React + Firebase starter for MR Deliverys (food and grocery delivery in Jaggampeta and nearby villages).

## Included in this starter
- Phone OTP authentication UI using Firebase Authentication + reCAPTCHA.
- Firestore user profiles with roles: customer, shop, rider, admin.
- Separate role dashboards.
- Customer product browsing and cart grouped into **separate orders per shop**.
- Shop product creation with image upload to Firebase Storage.
- Shop-specific order list and preparation status updates.
- Rider sees orders assigned to their UID and updates delivery status.
- Admin sees all orders and assigns delivery partners.
- Admin can upload products to selected shops and provision shop/rider accounts through an admin-only callable function.
- Firestore and Storage security rules.
- Admin-only Cloud Functions for provisioning shop/rider accounts and pausing accounts.
- Firebase Hosting configuration for a free-first `*.web.app` URL.

## Important: this is a production starter, not a completed launch
You must create/configure your Firebase project and deploy it. Test security rules with the Firebase Emulator before real customers use it. The UI is a starter and needs business-specific QA, privacy/terms pages, monitoring, and complete admin workflows. Phone OTP SMS may incur charges and Firebase may require billing for some functions or higher usage.

## Step-by-step setup

### A. Create Firebase project
1. Go to https://console.firebase.google.com/ and sign in with your Google account.
2. Create project named `mr-deliverys` (or another available project ID).
3. Add a Web App named `MR Deliverys Website`.
4. Copy the Firebase web config values.
5. Authentication → Sign-in method → enable **Phone**.
6. Authentication → Settings → Authorized domains: add `localhost` for local testing; the deployed `PROJECT_ID.web.app` domain should be added/verified as required.
7. Authentication → Settings → SMS region policy: allow India (+91) and restrict other regions if desired.
8. Firestore Database → create database. Start in production mode.
9. Storage → Get started.
10. Project settings → Web App config: copy values into `.env` based on `.env.example`.

### B. Install and run locally
Requires Node.js 20+ and npm.
```bash
npm install
cp .env.example .env
# edit .env with your Firebase web config
npm run dev
```
Open the local URL printed by Vite. Test Phone OTP using Firebase's configured test phone numbers first. Do not publish until real OTP and security rules have been tested.

### C. Deploy Firestore and Storage rules, hosting
Install Firebase CLI:
```bash
npm install -g firebase-tools
firebase login
firebase use --add
```
Select your Firebase project and set alias `default`.
```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
npm run build
firebase deploy --only hosting
```
Your free-first hosting URL will be `https://PROJECT_ID.web.app`.

### D. Admin bootstrap
1. Sign in once with the owner's phone number on the site.
2. Find that account's UID in Firebase Authentication.
3. Follow `scripts/MAKE_ADMIN.md` to set its Firestore user profile role to `admin`.
4. Deploy Cloud Functions (may require Blaze billing and billing setup):
```bash
cd functions
npm install
cd ..
firebase deploy --only functions
```
5. Use the admin-only `provisionAccount` callable from a secured admin tool to provision shop/rider accounts. Never allow public users to self-select admin/shop/rider roles.

### E. Required before public launch
- Implement admin UI for shop/rider account provisioning that calls `provisionAccount` (not direct user role writes).
- Verify Firestore rules with Firebase Emulator and test cross-account isolation.
- Add shop approval and owner-shop binding workflow; restrict shop creation to admin in production.
- **Before taking real payments/orders:** add trusted server-side order validation (re-read product prices, availability, shop ownership and delivery area; do not trust browser totals).
- Add delivery fees, service areas, order cancellation/refund policy, COD settlement and shop payout process.
- Add privacy policy, terms, contact/support details and FSSAI compliance checks for food partners.
- Configure backups, budget alerts, App Check, abuse/rate limits, and error monitoring.
- Test OTP delivery on Indian networks and check current SMS pricing/quotas.
- Add payment gateway only after merchant onboarding and compliance.
