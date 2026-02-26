## 💻 AlgoCare Frontend – Patient, Doctor & Admin Experience

The AlgoCare frontend is a **React + Vite + Material UI** single‑page application that delivers:

- 👥 A role‑aware interface for **patients**, **doctors**, and **admins**.
- 🌀 Smooth navigation and animations powered by **React Router** and **Framer Motion**.
- 🎨 A theme system that adapts colors and feel to the current module (patient, staff, emergency, pediatric).

| 🎨 Frontend Summary | |
| -------------------- | -------------------------------------------------------------- |
| 🎯 Purpose           | Single‑page experience for patients, doctors, and admins.     |
| 🧱 Tech              | React 18 · Vite · MUI · Emotion · React Router · Framer Motion |
| 🔗 API Layer         | Axios client in `src/lib/api.js` with JWT auto‑attach.        |
| 🚀 Dev Server        | `npm run dev` → `http://localhost:5173`                       |

---

### 🧰 Tech Stack

- **Framework**: React 18
- **Build Tool**: Vite
- **UI Library**: Material UI (MUI) with Emotion
- **Routing**: React Router
- **Animations**: Framer Motion
- **HTTP Client**: Axios with a centralized API instance

---

### 🧭 App Flow Overview

- **Entry point:** `src/main.jsx`
  - Creates a `Root` component that manages:
    - Theme mode (`light` / `dark`) persisted in `localStorage`.
    - Theme module (`patient`, `admin`, `staff`, `emergency`, `pediatric`) inferred from the URL.
  - Wraps the app in `ThemeProvider`, `CssBaseline`, and `BrowserRouter`.

- **Shell & routing:** `src/App.jsx`
  - Renders the top navigation (`Navbar`) and `BreadcrumbsBar`.
  - Uses `Routes` to define all major pages:
    - `/` – Home / landing.
    - `/login`, `/signup` – authentication.
    - `/queue/:doctorId` – live queue status view.
    - `/admin`, `/doctor`, `/patient` – dashboards for each role (protected routes).
    - `/pediatrics`, `/opd`, `/opd/:id` – department and doctor‑specific views.
    - `/resources` – patient education and resources hub.
    - `/about`, `/privacy` – static informational pages.
  - Wraps routing in `AnimatePresence` + `motion.div` for page transitions.

- **Route protection:** `components/Protected.jsx`
  - Ensures only users with specific roles (e.g., `"admin"`, `"doctor"`, `"patient"`) can access certain routes.

---

### 🌐 API Integration

All HTTP calls use a shared Axios instance from `src/lib/api.js`:

- Detects API base URL via:
  - `import.meta.env.VITE_API_URL` when set, or
  - Fallback: `<current-protocol>//<current-hostname>:5000`.
- Automatically attaches the `Authorization: Bearer <token>` header when a token is stored in `localStorage` under `algocare_token`.

> 💡 **Tip:** For production deployments, define `VITE_API_URL` to point to your deployed backend URL.

---

### ⚙️ Environment Configuration (Frontend)

Create a `.env` file in the `frontend` directory:

```env
VITE_API_URL=https://your-backend-domain.com
```

Any `VITE_*` variable will be exposed to the client at build time.

---

### 🧑‍💻 Installation & Local Development

From the repo root:

```bash
cd frontend
npm install
```

To start the development server:

```bash
npm run dev
```

By default, Vite will run on `http://localhost:5173`.  
If the backend is running on `http://localhost:5000`, the default auto‑detected API URL will work without extra configuration.

---

### 📦 Building for Production

To generate an optimized production build:

```bash
npm run build
```

This creates a `dist/` directory containing static assets that can be deployed to:

- Vercel / Netlify
- Static file hosting (S3 + CDN)
- Any Node/NGINX‑served static site

To preview the production build locally:

```bash
npm run preview
```

---

### 🎨 UI/UX Highlights

- **📱 Responsive Layout**
  - Uses MUI’s `Container`, `Box`, and Grid system to keep layouts polished on mobile, tablet, and desktop.

- **🌈 Dynamic Theming**
  - `makeTheme` (in `src/theme.js`) builds themes based on:
    - Mode (`light` or `dark`).
    - Current module (patient/admin/staff/emergency/pediatric).
  - The module is synchronized with the route so each role “feels” distinct.

- **✨ Micro‑Interactions**
  - Page transitions are animated using Framer Motion.
  - Breadcrumbs and navbar state give clear navigation context.

---

### 📂 Recommended Folder Structure (Frontend)

While the full structure may evolve, key folders include:

- `src/components/` – Shared UI components (Navbar, Protected, Breadcrumbs, etc.).
- `src/pages/` – Route‑level containers (Home, Dashboards, Resources, etc.).
- `src/lib/` – API helpers and shared utilities (`api.js`).
- `src/theme.js` – Theme creation logic for role‑based theming.

---

### 🔗 Connecting Frontend & Backend in Production

1. Deploy the backend (see `../backend/README.md`) and note your public API URL, e.g. `https://api.algocare.yourdomain.com`.
2. In `frontend/.env`, set:

   ```env
   VITE_API_URL=https://api.algocare.yourdomain.com
   ```

3. Rebuild the frontend:

   ```bash
   npm run build
   ```

4. Deploy the generated `dist/` folder to your static host.

End users will then interact with the SPA, which talks to the backend API and Socket.io server for live queue updates.

---

### 🧾 Ownership & Contact

Frontend authored as part of **AlgoCare** by **Team Alpha‑Gen**.

- **Owner:** **Sushil Panthi**
- **Email:** `npanthi718@gmail.com`
- **Web Portfolio:** [www.sushilpanthi.com](https://www.sushilpanthi.com)

