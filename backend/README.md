## ⚙️ AlgoCare Backend – API & Realtime Engine

The AlgoCare backend is a **Node.js + Express + MongoDB** service that powers:

- 🔐 Authentication & authorization.
- 🕒 Smart queue management and realtime updates.
- 🩺 Doctor scheduling, slots, and appointments.
- 📚 Public resources and patient‑facing endpoints.

It exposes REST APIs under `/api/*` and Socket.io channels for live queue and dashboard updates.

| 🔧 Backend Summary | |
| ------------------- | -------------------------------------------------------------- |
| 🎯 Purpose          | Core hospital engine for queues, auth, doctors & resources.   |
| 🧱 Tech             | Node.js · Express · MongoDB · Mongoose · Socket.io · JWT      |
| 🚪 Entry            | `src/server.js` → `start()` from `src/app.js`                 |
| 🌐 Default URL      | `http://localhost:5000` (configurable via `PORT` in `.env`)   |

---

### 🧰 Tech Stack

- **Runtime**: Node.js
- **Framework**: Express
- **Database**: MongoDB (via Mongoose)
- **Realtime**: Socket.io
- **Auth**: JWT with role‑based guards
- **Config**: `.env` using `dotenv`

---

### 🧠 Key Concepts

- **👥 Users & Roles**
  - Patients, doctors, and admins are represented by user documents with roles.
  - JWT tokens are issued on login and attached via `Authorization: Bearer <token>`.
  - Middleware enforces `requireAuth` and `requireRole([...])` on protected routes.

- **🕰 Queue Engine**
  - Each doctor has a tokenized queue.
  - Endpoints allow:
    - Creating tickets for patients.
    - Calling the next patient.
    - Marking consultations as complete.
    - Pausing and resuming queues.
  - Queue events are emitted via Socket.io for live dashboards and status screens.

- **📅 Doctor Scheduling**
  - Doctors manage time slots (single or recurring) via dedicated endpoints.
  - The engine avoids conflicting slots and can generate bulk slot grids.
  - Slots and appointments drive waiting‑time estimates and availability stats.

---

### 📁 File & Module Overview

- `src/app.js`
  - Creates the Express app.
  - Configures CORS, JSON, logging, health check route, and all API route mounts.
  - Binds Socket.io to the HTTP server and exports a `start()` function to boot the app.

- `src/server.js`
  - Imports `start()` and launches the server (used by `npm start` and `npm run dev`).

- `src/routes/*.js`
  - `authRoutes.js`: `/api/auth/login` and `/api/auth/signup`.
  - `queueRoutes.js`: `/api/queue/*` endpoints including doctor queues and public ticket creation.
  - `doctorRoutes.js`, `patientRoutes.js`, `adminRoutes.js`: role‑specific dashboards and operations.
  - `doctorsPublicRoutes.js`, `resourcesPublicRoutes.js`: public‑facing doctor listings and resource hub.

- `src/controllers/*.js`
  - Control request/response logic, calling into models, repositories, and services.
  - `doctorController.js`: doctor profile, scheduling, appointments, and queue‑related events.

- `src/models/*.js`
  - Mongoose models for `Doctor`, `Patient`, `Appointment`, `Resource`, etc.

- `src/repositories/*.js`
  - Encapsulate database access patterns (e.g., `doctorRepo`, `resourceRepo`, `appointmentRepo`).

- `src/services/*.js`
  - `queueEngine.js` calculates moving‑average ETAs and drives advanced queue behavior.
  - `authService.js` wraps token generation and validation helpers.

- `src/socket/index.js`
  - Initializes Socket.io on the HTTP server.
  - Exposes helpers such as `emitQueueUpdate`, `broadcastPulse`, and `emitDoctorUpdate`.

---

### 🔧 Environment Configuration

Create a `.env` file in the `backend` directory. Example:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@cluster/.../AlgoCare_Hack
JWT_SECRET=your_long_random_secret
PORT=5000
CORS_ORIGIN=http://localhost:5173
EMAIL_FROM=no-reply@algocare.local
SMTP_HOST=smtp.yourprovider.com
SMTP_PORT=587
SMTP_USER=your_smtp_user
SMTP_PASS=your_smtp_password
```

> 🔐 **Security note:** Never commit `.env` to Git or share real credentials. The `.gitignore` at the repo root already excludes env files.

---

### 🧑‍💻 Installation & Local Development

From the repo root:

```bash
cd backend
npm install
```

Ensure your `.env` is configured, then:

```bash
# Development (with file watching)
npm run dev

# Production-style run
npm start
```

The API will default to `http://localhost:5000` unless `PORT` is overridden.

---

### 🌐 API & Routing Highlights

- **🔑 Auth**
  - `POST /api/auth/signup` – register a new user (patient/doctor/admin, depending on input and rules).
  - `POST /api/auth/login` – authenticate and receive a JWT token.

- **🕒 Queues**
  - `GET /api/queue/doctor/:doctorId` – fetch a doctor’s queue and ETA details.
  - `POST /api/queue/ticket` – create a new ticket/token for a patient.
  - `POST /api/queue/doctor/:doctorId/call-next` – doctor/admin calls the next patient.
  - `POST /api/queue/doctor/:doctorId/complete` – mark consultation as completed.
  - `POST /api/queue/doctor/:doctorId/pause` / `resume` – control queue visibility and intake.

- **🩺 Doctors & Patients**
  - Profile management, slot scheduling, appointment management, and analytics via doctor/admin routes.
  - Patients can view and manage their own appointments (where enabled).

- **📚 Public Resources**
  - Public endpoints to list doctors, departments, and health resources for patient‑facing pages.

---

### 🔄 Realtime Layer

The backend uses Socket.io (via `src/socket/index.js`) to broadcast:

- 🔔 Queue updates when tickets are created, called, completed, or cancelled.
- 📡 Pulse metrics such as:
  - Active doctors.
  - Available beds.
  - Average waiting time.

These events drive dynamic dashboards and patient screens on the frontend without manual refresh.

---

### 📈 Testing & Monitoring Ideas

While not all are implemented yet, this backend is structured to support:

- ✅ Automated tests (Jest, Vitest, or similar) for controllers and services.
- 📜 Centralized logging (Winston, pino) wired into Express middleware.
- 📊 Metrics export (Prometheus/Grafana) and health checks via `/health`.

These are natural next steps for hardening the service for production.

---

### 🧾 Ownership & Contact

Backend authored as part of **AlgoCare** by **Team Alpha‑Gen**.

- **Owner:** **Sushil Panthi**
- **Email:** `npanthi718@gmail.com`
- **Web Portfolio:** [www.sushilpanthi.com](https://www.sushilpanthi.com)

