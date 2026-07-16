# SpendSmart

A personal **expense & spending tracker** web app. Log in, record transactions,
and track your spending over time from a dashboard. (UI is in Arabic.)

## Features

- **Authentication** — email/password login (Firebase Auth).
- **Add transactions** — record income/expenses.
- **Dashboard** — overview of your spending.
- **History** — browse past transactions.
- **Settings** — manage your account/preferences.

## Tech stack

- **Frontend:** vanilla HTML, CSS, and JavaScript (ES modules)
- **Backend:** [Firebase](https://firebase.google.com/) — Authentication + Cloud Firestore
- **Hosting:** Firebase Hosting

## Project structure

```
index.html            Login page
dashboard.html        Spending dashboard
add-transaction.html  Add a transaction
history.html          Transaction history
settings.html         Account settings
404.html              Not-found page
css/style.css         Styles
js/                   App logic (auth, dashboard, add-transaction, history,
                      settings, firebase-config)
firebase.json         Firebase Hosting config
```

## Running locally

Serve the folder with any static file server:

```bash
npx serve .
# or
python -m http.server
```

To deploy: `firebase deploy` (requires the Firebase CLI and access to the project).

> **Note:** `js/firebase-config.js` holds the Firebase **web** config (public by design —
> access is controlled by Firestore Security Rules, not by hiding these values).
