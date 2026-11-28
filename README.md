# CareBuddy — AI-Powered Healthcare Assistant

A smart healthcare assistant designed to help users access health information through an AI-powered conversational interface.

CareBuddy is a React-based healthcare application with patient and doctor workflows: appointment booking, medication reminders, health records, and vital tracking. It integrates the Google Gemini API for informational, non-diagnostic symptom guidance, with Firebase Authentication and Cloud Firestore for sign-in and data.

> The AI component is intended for informational support only, not diagnosis or medical treatment.

## Features

- Patient and doctor dashboards
- Appointment booking with conflict prevention
- Medication reminders and tracking
- Digital health records vault
- Vital tracking with trends
- AI-assisted health information (Gemini API, non-diagnostic only)
- Access-control checks and Firestore security rules

## Tech stack

React 19 · Vite · JavaScript · Tailwind CSS · Firebase Authentication · Cloud Firestore · Google Gemini API · Recharts

## Getting started

```bash
npm install
cp .env.example .env
# Fill in your Firebase config and Gemini API key in .env
npm run dev
```

## Project structure

- `src/main.jsx`, `src/App.jsx`, `src/index.css` — app entry, routing, theme
- `src/lib/firebase.js` — Firebase init (Auth, Firestore, Storage) from `.env`
- `src/context/` — `AuthContext` (sign-in state) and `NotificationContext`
- `src/components/` — `ProtectedRoute` (role guard) and `AppHeader`
- `src/pages/` — `SignIn`, `SignUp`
- `src/pages/patient/` — PatientHome, HealthProfile, Medications, Vitals, BookAppointment, Insurance, HealthChat, RecordsVault, Prescriptions
- `src/pages/doctor/` — DoctorDashboard, CompleteDoctorProfile, ManageSlots, PatientRecords
- `firestore.rules` — Firestore security rules
- `CareBuddy-wireframes.html` — UI wireframes
- `docs/` — capstone poster, presentation, and technical write-up
- `seed-data/` — demo Firestore seed data and sample report images
- `.env.example` — blank template for the Firebase/Gemini config (never commit a filled `.env`)

## Author

Sarath Babu Chinige — M.S. Information Systems, Indiana Institute of Technology. Capstone project, led as team lead of a three-member team (August – October 2026).

- LinkedIn: https://linkedin.com/in/sarath-babu-chinige-a1b147262
- GitHub: https://github.com/SARATHCHITTI
