# ROADRESCUE Evaluation Data Encoder

A local, administrator-only web application for encoding paper-based ROADRESCUE capstone evaluation questionnaires into Firebase Firestore. It computes Chapter 4 statistics from the saved responses and exports Excel workbooks.

This is **not** a public survey. There is no registration page. The administrator account must be created manually in Firebase Authentication.

## Features

- Firebase Email/Password administrator login and protected routes
- Encoder form with the exact 31 rating statements and a blank/null option for unanswered items
- Firestore storage in the `evaluationResponses` collection, one document per questionnaire
- Dashboard with live respondent counts, distributions, and weighted means
- Stakeholder options: Citizen, Tricycle Driver, Emergency Responder, System Administrator, and IT Expert
- Responses table with search, filters, full detail view, edit, and confirmed deletion
- Chapter 4 analytics with per-item frequencies, percentages, valid `N`, weighted means, category means, per-category item ranks, verbal interpretations, and overall means
- Excel export with raw records plus Chapter 4 summary sheets
- Suggested interpretation ranges applied automatically to analytics and updated with live Firestore data; ranges remain editable
- Responsive navy, white, and light-blue admin interface

## Project structure

```text
index.html
.env.example              Template for Firebase web configuration
.gitignore                Keeps .env and build output out of source control
firebase.json             Firebase CLI configuration for rules deployment
firestore.rules           Admin-only Firestore Security Rules
vite.config.js            Vite local server/build configuration
capacitor.config.json     Capacitor app identity and web asset directory
android/                  Native Android project used to build the APK
.github/workflows/        GitHub Actions APK build workflow
src/
  main.js                 Routing, auth guard, Firestore listener, login page
  css/style.css           Complete responsive design system
  js/
    firebase.js           Firebase SDK initialization from Vite env vars
    auth.js               Sign-in, sign-out, admin UID check, error messages
    appState.js           Shared Firestore snapshot
    questions.js          Exact questionnaire statements and rating IDs
    data.js               Firestore CRUD and response ID generation
    stats.js              Chapter 4 statistics and weighted mean calculations
    ratingForm.js         Shared encoder/edit form
    form.js               New-response encoder page behavior
    dashboard.js          Dashboard metrics and Chart.js charts
    responses.js          Responses table, details, edit, delete, filtered export
    analytics.js          Chapter 4 tables, charts, interpretation settings
    export.js             SheetJS workbook generation
    exportPage.js         Excel export page
    ui.js                 Modals, toasts, formatting, and HTML helpers
```

## Requirements

- Node.js 20 or newer (Node.js 26 was used during development)
- Google Chrome
- A Firebase project with Authentication and Firestore enabled

## Firebase setup

### 1. Create the Firebase project

1. Go to the Firebase console and create or select a project.
2. Add a **Web app** to the project.
3. Copy the web app configuration values shown by Firebase.
4. Create a Firestore database. Production mode is recommended; do not use open test-mode rules for the final setup.

### 2. Enable Email/Password sign-in

1. In the Firebase console, open **Authentication**.
2. Open the **Sign-in method** tab.
3. Enable **Email/Password**.
4. Save the change.
5. Open the **Users** tab.
6. Click **Add user** and manually create the single administrator account with an email and password.
7. Copy that user's **UID** from the Users table. This is the admin UID.

The administrator password is never stored in this project. It exists only in Firebase Authentication.

### 3. Configure environment variables

1. Copy `.env.example` to `.env`:

   ```powershell
   Copy-Item .env.example .env
   ```

2. Open `.env` and replace every placeholder:

   ```dotenv
   VITE_FIREBASE_API_KEY=your_actual_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your-project-id.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-project-id.firebasestorage.app
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_app_id
   VITE_FIREBASE_MEASUREMENT_ID=your_measurement_id_or_blank
   VITE_ADMIN_UID=the_uid_copied_from_firebase_authentication
   ```

3. Save the file. `.env` is listed in `.gitignore` and will not be committed.

> Vite reads `.env` when the dev server starts. Restart `npm run dev` after changing it.

`VITE_ADMIN_UID` is only a client-side convenience guard. It is visible in the browser bundle and is **not** a security boundary. The Firestore rules below are what actually protect the data.

### 4. Replace the admin UID in Firestore rules

Open `firestore.rules` and find this line near the top:

```javascript
request.auth.uid == "PASTE_ADMIN_UID_FROM_FIREBASE_AUTH";
```

Replace only the placeholder string with the UID copied from Firebase Authentication, for example:

```javascript
request.auth.uid == "2QkLmN8vT4YhZ1aB3cD5eF7gH9jK";
```

Keep the quotation marks. Do not replace the whole line. Do not paste an email address; Firebase rules compare UIDs.

The rules allow only that UID to read, create, update, or delete documents in `evaluationResponses`. They also validate stakeholder, age group, gender, comments, and all 31 rating values. Ratings must be integers `1`, `2`, `3`, `4`, or `null`. The allowed stakeholder values include `IT Expert`; redeploy the rules after changing this list.

### 5. Deploy the Firestore rules

Install the Firebase CLI if needed:

```powershell
npm install -g firebase-tools
```

Sign in and select the project:

```powershell
firebase login
firebase use --add
```

From the project root, deploy only the Firestore rules:

```powershell
firebase deploy --only firestore:rules
```

Do not run this step with the placeholder UID still in `firestore.rules`, or nobody will be able to access the collection.

## Install and run locally

From the project root:

```powershell
npm install
```

Start the local Vite server:

```powershell
npm run dev
```

Open Google Chrome and go to:

```text
http://127.0.0.1:5173
```

If you opened the project through WAMP instead, the source page redirects to the built app at `http://localhost/roadrescue-encoder/dist/`. Run `npm run build` after changing source files, then refresh. Do not double-click `index.html`; browser module security blocks that.

Sign in with the administrator email and password created in Firebase Authentication.

To create a production build:

```powershell
npm run build
```

To preview the production build locally:

```powershell
npm run preview
```

## Build and download the Android APK from GitHub

The Android app is packaged with Capacitor. The private repository workflow builds a **debug APK** for testing; it is not a Play Store release.

1. Create a **private** GitHub repository named `roadrescue-encoder-android` under `robelmanalon`.
2. Before pushing, add these repository Actions secrets in **Settings → Secrets and variables → Actions → New repository secret**:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_FIREBASE_MEASUREMENT_ID` (may be blank)
   - `VITE_ADMIN_UID`
3. From PowerShell in the project folder, initialize Git and push the source:

   ```powershell
   git init
   git add .
   git commit -m "Prepare ROADRESCUE Android app"
   git branch -M main
   git remote add origin https://github.com/robelmanalon/roadrescue-encoder-android.git
   git push -u origin main
   ```

4. Open the repository's **Actions** tab and wait for **Build Android APK** to finish.
5. Open the completed workflow run, download the `roadrescue-encoder-debug-apk` artifact, and extract `app-debug.apk`.
6. Transfer the APK to the Android phone and install it. Android may ask permission to install apps from that file source.

The APK workflow reads Firebase configuration from GitHub Actions secrets and does not commit `.env`. Firebase web-app values are included in the built client bundle because the Firebase web SDK requires them; access to Firestore must continue to be enforced by the deployed Firestore Security Rules.

For local development, create `.env` as described in Firebase setup, then run `npm run android:sync`. Building/installing locally also requires Android Studio with Android SDK 36 and a compatible JDK.

## How the data is stored

Each saved paper questionnaire creates one document in:

```text
evaluationResponses/{responseId}
```

The document contains:

```javascript
{
  responseId: "RR-20261130-143000-AB12CD34",
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(), // only after an edit
  stakeholderType: "Citizen",
  ageGroup: "26-35 yrs old",   // or null
  gender: "Female",
  isoRatings: {
    iso_1_1: 4,
    iso_1_2: null,
    // ... 19 ISO fields total
  },
  utautRatings: {
    utaut_1_1: 3,
    // ... 12 UTAUT fields total
  },
  commentsRecommendations: ""
}
```

Unanswered paper items are stored as `null`. The encoder never assigns a default rating.

## Statistics

The Chapter 4 module uses only valid numeric ratings:

```text
Weighted Mean = (4 × f4 + 3 × f3 + 2 × f2 + 1 × f1) / total valid ratings
```

- `f4`, `f3`, `f2`, and `f1` are frequencies of each rating.
- `null` and unanswered ratings are excluded from the denominator.
- If a statement has no valid ratings, its mean is shown as `N/A`.
- The page displays the number of saved respondents included and the valid `N` for every statement.
- Verbal interpretations use the suggested 4-point scale ranges by default and recalculate whenever Firestore response data changes. You can edit and save different ranges in the Analytics page; settings are saved in that browser.

## Excel export

The export buttons download an `.xlsx` workbook with these sheets:

1. `Responses` — response IDs, timestamps, respondent information, comments, and all 31 rating columns
2. `ISO 25010 Summary` — per-statement frequencies, percentages, valid `N`, and weighted means
3. `UTAUT Summary` — the same statistics for UTAUT statements
4. `Category Summary` — category-level results and overall rows
5. `Overall Summary` — ISO, UTAUT, and overall evaluation means plus the formula

The Responses module and Export page can export filtered rows. The Chapter 4 Analytics page exports the full summary workbook.

## Troubleshooting

- **`Firebase is not configured`**: copy `.env.example` to `.env`, fill in the real values, and restart the dev server.
- **`permission-denied`**: confirm the admin UID was replaced in `firestore.rules` and the rules were deployed. Also confirm the signed-in account UID matches.
- **`auth/invalid-credential`**: the email or password does not match the manually created Firebase Authentication user.
- **Empty dashboard and analytics**: this is expected until at least one response is successfully saved. No sample records are generated.
- **Charts do not appear**: ensure Chrome is up to date and there are no console errors from Chart.js.
- **Export says there are no responses**: save at least one Firestore response first.

## Security notes

- No public registration exists.
- No admin password appears in source code or `.env`.
- Firebase web config values are public identifiers; the admin UID check in the client is only a convenience guard.
- Firestore Security Rules are the real access control and must be deployed with the correct admin UID.
- The final rules are not open test-mode rules.
