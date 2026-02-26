<div align="center">

<h1>🩺 AlgoCare</h1>

<strong>Smart Hospital Queue & Resource Orchestration</strong>

🚀 Real‑time queues · 📊 Live analytics · 🧭 Role‑based workflows  
<em>Built for the Sipna College, Amravati Hackathon by <strong>Team Alpha‑Gen</strong>.</em>

<br />

<img src="https://img.shields.io/badge/Stack-Node.js%20%7C%20React%20%7C%20MongoDB-2e7d32?style=for-the-badge" alt="Tech stack" />
<img src="https://img.shields.io/badge/Event-Sipna%20College%20Hackathon-1976d2?style=for-the-badge" alt="Hackathon" />
<img src="https://img.shields.io/badge/Team-Alpha--Gen-6a1b9a?style=for-the-badge" alt="Team Alpha-Gen" />

<br />

<p>
  <a href="#-vision">Vision</a> ·
  <a href="#-features">Features</a> ·
  <a href="#-architecture--tech-stack">Architecture</a> ·
  <a href="#-getting-started">Getting Started</a> ·
  <a href="#-deployment-overview">Deployment</a> ·
  <a href="#-team--credits">Team</a>
</p>

</div>

---

### 🎯 Vision

AlgoCare is a full‑stack **hospital workflow assistant** that:

- **Optimizes patient queues** across departments and doctors.
- **Streams real‑time status** to patients, doctors, and admins using websockets.
- **Surfaces resources & education** for patients via a curated content hub.
- **Keeps UX first**, with a modern, theme‑aware **React + MUI** interface.

> 🧪 Crafted during the **Sipna College, Amravati Hackathon** by **Team Alpha‑Gen**.

---

### ✨ Features

- **🕒 Smart Queue Management**
  - Token‑based queue system per doctor.
  - Call‑next, complete, pause, and resume flows for doctors/admins.
  - Live queue status for patients (Socket.io powered).

- **👥 Role‑Aware Experience**
  - **Patient**: view queues, register, track status, explore resources.
  - **Doctor**: manage personal queue, control consultation flow, manage slots.
  - **Admin**: oversee doctors, patients, and queues at a hospital level.

- **⚙️ Real‑Time & Resilient Backend**
  - Express API with clear route separation:
    - `/api/auth`, `/api/queue`, `/api/doctor`, `/api/admin`, `/api/patient`, `/api/doctors`, `/api/resources`.
  - Socket.io for live queue, pulse, and dashboard updates.
  - MongoDB + Mongoose for persistent, flexible data models.

- **🎨 Polished Frontend UX**
  - React + Vite + Material UI with **role‑based themes** (patient, admin, staff, emergency, pediatric).
  - Animated route transitions (Framer Motion) and responsive layout.
  - Centralized Axios client with automatic JWT attachment.

| 🚦 Smart Queues | 👥 Role Experiences |
| --------------- | ------------------- |
| Token‑based queues per doctor with call‑next, complete, pause, and resume actions, plus live ETA hints for waiting patients. | Tailored views and dashboards for **patients**, **doctors**, and **admins**, each with just‑right data and controls. |

| ⚙️ Realtime Engine | 🎨 Delightful UX |
| ------------------ | ---------------- |
| Express + Socket.io broadcasting queue pulses, bed stats, and doctor load in real time for dashboards and public screens. | React + Vite + MUI with animated route transitions, responsive layout, and role‑colored themes that feel “hospital‑native”. |

---

### 🧩 Architecture & Tech Stack

**🛠 Backend (`/backend`)**

- Node.js, Express
- MongoDB + Mongoose
- Socket.io (real‑time queue events)
- JWT‑based authentication
- Dotenv‑driven configuration

**💻 Frontend (`/frontend`)**

- React 18 + Vite
- React Router
- Material UI (MUI) + Emotion
- Framer Motion
- Axios + shared API abstraction

---

### 🧑‍💻 Getting Started

#### 1️⃣ Prerequisites

- Node.js (LTS recommended) and npm
- A MongoDB instance (Atlas or self‑hosted)

> 🔐 **Security:** Do **not** commit real credentials. The existing `backend/.env` contains sensitive values – rotate them for production and keep them private.

---

#### 2️⃣ Clone the repository

```bash
git clone <your-github-repo-url> algocare
cd algocare
```

---

#### 3️⃣ Backend setup (`/backend`)

1. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create a `.env` file in `backend` with at least:

   ```env
   MONGODB_URI=<your-mongodb-connection-string>
   JWT_SECRET=<a-long-random-secret>
   PORT=5000
   CORS_ORIGIN=http://localhost:5173
   EMAIL_FROM=<from-address-for-emails>
   SMTP_HOST=<smtp-host>
   SMTP_PORT=587
   SMTP_USER=<smtp-user>
   SMTP_PASS=<smtp-password>
   ```

3. Run the API in development:

   ```bash
   npm run dev
   ```

4. For production‑style run (e.g. on a server/PM2):

   ```bash
   npm start
   ```

The main entrypoint is `src/server.js`, which boots the Express app from `src/app.js`, attaches Socket.io, connects MongoDB, and listens on `PORT`.

---

#### 4️⃣ Frontend setup (`/frontend`)

1. Open a new terminal and install dependencies:

   ```bash
   cd frontend
   npm install
   ```

2. (Optional but recommended) configure the API base URL via Vite:

   - Create a `.env` file in `frontend`:

     ```env
     VITE_API_URL=https://your-backend-domain.com
     ```

   - If `VITE_API_URL` is not set, the app auto‑detects the API as `window.location.protocol//window.location.hostname:5000`, which is perfect for local `frontend:5173` + `backend:5000` setups.

3. Run the frontend in development:

   ```bash
   npm run dev
   ```

4. Create a production build:

   ```bash
   npm run build
   ```

   The static assets will be generated in `frontend/dist` and can be deployed to any modern static host.

---

### 🚀 Deployment Overview

- **☁️ Backend deployment**
  - Target any Node‑compatible host (Render, Railway, VPS, etc.).
  - Use `npm install` followed by `npm start`.
  - Set environment variables as described in the backend section.
  - Expose the API base URL over HTTPS and configure CORS with your frontend origin.

- **🌐 Frontend deployment**
  - Run `npm run build` in `frontend`.
  - Deploy `frontend/dist` to a static host (Vercel, Netlify, S3 + CloudFront, etc.).
  - Set `VITE_API_URL` at build time to point to your deployed backend.

---

### 🗂 Project Structure

```text
AlgoCare Final/
  backend/        # Node.js + Express + MongoDB + Socket.io API
  frontend/       # React + Vite + MUI single-page application
  Final PPT...    # Hackathon presentation deck
```

Each of `backend` and `frontend` has its own `README.md` with more focused, deep documentation.

---

### 👨‍💻 Team & Credits

**Hackathon:** Sipna College, Amravati  
**Team:** <strong>Team Alpha‑Gen</strong>

| Member | Role | Notes |
|--------|------|-------|
| **Sushil Panthi** | Technical Lead & Full‑Stack Developer | Backend architecture, frontend integration, deployment strategy |
| **Ganesh Mandal Dhanuk** | Frontend Designer & Documentation Supporter | UI/UX design, React views, copy and documentation |

---

### 📇 Ownership & Contact

- **Owner:** **Sushil Panthi**
- **Email:** `npanthi718@gmail.com`
- **Web Portfolio:** [www.sushilpanthi.com](https://www.sushilpanthi.com)

For collaboration, deployment help, or further enhancements, feel free to reach out.

