<p align="center">
  <img src="assets/club-logo.png" alt="Cybersecurity Club of GCET Logo" width="380" />
</p>

<h1 align="center">Cybersecurity Club of GCET</h1>

<p align="center">
  <strong>The official web platform and operations management system for the Cybersecurity Club at Geethanjali College of Engineering and Technology (GCET).</strong>
</p>

<p align="center">
  <a href="https://nextjs.org"><img src="https://img.shields.io/badge/Next.js-16.2-black?style=for-the-badge&logo=next.js&logoColor=white" alt="Next.js" /></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19.2-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" /></a>
  <a href="https://www.typescriptlang.org/"><img src="https://img.shields.io/badge/TypeScript-5.0-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" /></a>
  <a href="https://tailwindcss.com"><img src="https://img.shields.io/badge/Tailwind_CSS-4.0-38B2AC?style=for-the-badge&logo=tailwind-css&logoColor=white" alt="Tailwind CSS" /></a>
  <a href="https://expressjs.com"><img src="https://img.shields.io/badge/Express.js-Backend-000000?style=for-the-badge&logo=express&logoColor=white" alt="Express.js" /></a>
  <a href="https://developers.google.com/sheets/api"><img src="https://img.shields.io/badge/Google_Sheets_API-v4-34A853?style=for-the-badge&logo=google-sheets&logoColor=white" alt="Google Sheets API" /></a>
</p>

<p align="center">
  <a href="#-about-the-club">About</a> •
  <a href="#-key-features">Features</a> •
  <a href="#-system-architecture">Architecture</a> •
  <a href="#-tech-stack">Tech Stack</a> •
  <a href="#-getting-started">Getting Started</a> •
  <a href="#-project-structure">Structure</a> •
  <a href="#-license">License</a>
</p>

---

## 🛡️ About the Club

The **Cybersecurity Club of GCET** is a student-driven technical community dedicated to advancing ethical hacking, capture-the-flag (CTF) competitions, reverse engineering, defensive cybersecurity, and secure software development.

This website shows the club's events and members, takes registrations and payments, and gives the club's admins a place to run it all.

---

## ✨ Key Features

**For students**
- The open event, its price, how many places are left and the closing date. Registration stays open until an admin marks the event finished.
- Registration alone or as a team, with a team size set for each event. Answers are kept if the connection drops or the form is closed.
- Google sign-in and Cashfree payments, with a confirmation email.
- Pages that are readable before any JavaScript loads, for slow connections.

**For admins** (`/dashboard`)
- **Overview**: unpaid registrations, failed emails and how full the event is.
- **Check-in**: search a roll number or name and mark people present. Marks made without a connection are saved when it returns.
- **Registrations**: search and filters, payment status, confirmation emails, CSV and PDF downloads.
- **Events, announcements, members, settings** and a log of every change.

---

## 🏛️ System Architecture

```
                               ┌─────────────────────────┐
                               │       Client / Web      │
                               └────────────┬────────────┘
                                            │
                                            ▼
                          ┌───────────────────────────────────┐
                          │   Next.js 16 App Router (Vercel)  │
                          │   - Public and admin pages        │
                          │   - Google sign-in                │
                          │   - Cashfree checkout             │
                          └─────────────────┬─────────────────┘
                                            │ HTTPS REST API
                                            ▼
                          ┌───────────────────────────────────┐
                          │      Express + TypeScript API     │
                          │   - Sign-in and admin roles       │
                          │   - Payment verification          │
                          │   - Confirmation emails (Brevo)   │
                          │   - Rate limiting                 │
                          └─────────────────┬─────────────────┘
                                            │ Service Account JWT
                                            ▼
                          ┌───────────────────────────────────┐
                          │     Google Sheets API Database    │
                          │   - Events, registrations         │
                          │   - Members, settings, activity   │
                          └───────────────────────────────────┘
```

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: [Next.js 16 (Turbopack)](https://nextjs.org/) + [React 19](https://react.dev/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/), with the club's colours in `src/app/globals.css`
- **Authentication**: [@react-oauth/google](https://www.npmjs.com/package/@react-oauth/google)
- **Payments**: Cashfree Payment Gateway Integration
- **PDF Generation**: [jsPDF](https://github.com/parallax/jsPDF) & [jspdf-autotable](https://github.com/simonbengtsson/jsPDF-AutoTable)

### Backend
- **Runtime**: [Node.js](https://nodejs.org/) + [Express.js](https://expressjs.com/)
- **Language**: [TypeScript](https://www.typescriptlang.org/)
- **Payments**: Cashfree PG SDK (`cashfree-pg`) with secure webhook verification
- **Database & Storage**: [Google Sheets API v4](https://developers.google.com/sheets/api) via Google APIs Client Library
- **Security & Utilities**: `cors`, `helmet`, `express-rate-limit`, `zod`, `morgan`, `dotenv`

---

## 📁 Project Structure

```
CS-CLUB/
├── assets/                 # Images used by this README
├── docs/                   # Architecture, API and deployment notes
├── frontend/               # Next.js website
│   ├── public/             # Logos, member photos, event photos, posters
│   └── src/
│       ├── app/(site)/     # Public pages
│       ├── app/dashboard/  # Admin pages
│       ├── components/     # site, events (registration), admin, ui (buttons, fields, dialogs)
│       ├── content/        # Members, programmes, contact details, posters
│       └── lib/            # API client, checkout, drafts, attendance, exports
└── backend/                # Express API
    ├── src/
    │   ├── routes/         # Paths and access rules
    │   ├── controllers/    # Request handling
    │   ├── services/       # Registration, payment, email and capacity rules
    │   ├── repositories/   # Google Sheets reads and writes
    │   └── validators/     # Request checks
    └── tests/
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js**: `20.9` or higher
- **npm** or **pnpm**
- Google Cloud Service Account credentials (for Google Sheets backend)

---

### 1. Clone the Repository
```bash
git clone https://github.com/S-Venky-06/CS-CLUB-WEBSITE.git
cd CS-CLUB-WEBSITE
```

---

### 2. Frontend Setup

```bash
cd frontend
npm install
```

Create a `.env.local` file inside the `frontend` directory:
```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_GOOGLE_CLIENT_ID=your_google_client_id_here
NEXT_PUBLIC_CASHFREE_ENVIRONMENT=SANDBOX
```

Start the development server:
```bash
npm run dev
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser.

---

### 3. Backend Setup

```bash
cd ../backend
npm install
```

Configure your `.env` file inside the `backend` directory:
```env
PORT=5000
NODE_ENV=development
FRONTEND_URL=http://localhost:3000
SESSION_SECRET=replace-with-a-random-secret-of-at-least-32-characters
GOOGLE_CLIENT_ID=your_google_client_id_here

# Google Sheets Config
GOOGLE_SPREADSHEET_ID=your_spreadsheet_id_here
GOOGLE_SERVICE_ACCOUNT={"client_email":"service-account@project.iam.gserviceaccount.com","private_key":"-----BEGIN PRIVATE KEY-----\n...\n-----END PRIVATE KEY-----\n"}

SUPER_ADMIN_EMAILS=you@example.com

# Payments (use SANDBOX while testing)
CASHFREE_APP_ID=your_cashfree_app_id
CASHFREE_SECRET_KEY=your_cashfree_secret_key
CASHFREE_ENVIRONMENT=SANDBOX

# Optional: confirmation emails
BREVO_API_KEY=your_brevo_api_key
```

For a new, empty spreadsheet, create the tabs and headings once:
```bash
npm run init-db
```

Start the backend server:
```bash
npm run dev
```
The API server will listen at **[http://localhost:5000](http://localhost:5000)**.

Run the tests with `npm test` in `backend`. They don't touch the spreadsheet or Cashfree. The development server does: it uses whichever spreadsheet is in `.env`, so point it at a copy.

---

## 🔧 Running the Site

### Adding an event poster
1. Put the image in `frontend/public`, ideally a WebP around 1200 px wide.
2. Add a line to `eventPosters` in `frontend/src/content/club.ts`, using the event ID shown in the admin event form:
   ```ts
   export const eventPosters: Record<string, string> = {
     "cyber-congress-6": "/cyber-congress-6.webp",
   };
   ```

An event without a poster simply shows its details.

### Updating the public Members page
Edit `frontend/src/content/members.ts` and put photos in `frontend/public/members`. The admin Members page is separate: it only decides who can open the admin pages.

### Removing Cashfree
Free events never contact Cashfree. To drop it completely, first decide how paid events will be confirmed, then:

1. **Finish open payments.** Set the price of active events to 0 and wait at least 30 minutes, so no order is still being paid.
2. **Backend:** delete `services/cashfree.service.ts`, `routes/webhook.routes.ts` and the webhook handler. In `payment.controller.ts`, replace the paid branch of `createOrder` and all of `verifyPayment`; `confirmPayment()` in `registration.service.ts` can stay, since any payment method can call it. Remove the `CASHFREE_*` values from `config/environment.ts` and the raw-body handling for the webhook in `app.ts`.
3. **Frontend:** delete `lib/checkout.ts` and `types/cashfree-js.d.ts`, then replace the `openCheckout` step in `components/events/useRegistration.ts`.
4. **Wording:** update the last step of `RegistrationForm.tsx`, the cancel message in `components/admin/Events.tsx`, and the refund, terms and privacy pages.
5. **Packages and settings:** uninstall `cashfree-pg` (backend) and `@cashfreepayments/cashfree-js` (frontend), then remove the Cashfree variables from both Vercel projects and the webhook from the Cashfree dashboard.

---

## 📜 License

This project is licensed under the [MIT License](./LICENSE).

---

<p align="center">
  <strong>Cybersecurity Club • Geethanjali College of Engineering and Technology</strong><br />
  Securing the Future, One Byte at a Time. 🔒
</p>
