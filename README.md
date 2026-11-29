# MediQueue 🏥

> **Smart Hospital Queue Management System** — eliminate physical waiting queues in hospitals with real-time token management, online/offline booking, and live dashboards.

[![Live Demo](https://img.shields.io/badge/Frontend-Vercel-black?logo=vercel)](https://mediqueue.vercel.app)
[![Backend](https://img.shields.io/badge/Backend-Render-purple?logo=render)](https://mediqueue-api.onrender.com)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)
[![PRD](https://img.shields.io/badge/Docs-PRD-blue)](docs/PRD.md)

---

## 📌 What is MediQueue?

A patient walks into a hospital. Instead of standing in a physical queue for 3 hours, they:
- Book a token **online from home**, or
- Register **offline at the reception**

Both get a token number from the **same shared queue** per doctor. The doctor dashboard, reception, and a **TV display screen** all update live via **Socket.IO**.

---

## 🗺️ System Architecture

```mermaid
graph TB
    subgraph Clients
        P[🧑 Patient Browser]
        R[🖥️ Reception Desk]
        D[👨‍⚕️ Doctor Dashboard]
        TV[📺 Display Screen]
        A[⚙️ Admin Panel]
    end

    subgraph Frontend ["Frontend — React + Vite (Vercel)"]
        F[React App :5173]
    end

    subgraph Backend ["Backend — Node.js + Express (Render)"]
        API[REST API :3000]
        SIO[Socket.IO Server]
    end

    subgraph Database
        DB[(PostgreSQL / SQLite)]
    end

    P & R & D & TV & A --> F
    F -- HTTP /api --> API
    F -- WebSocket --> SIO
    API --> DB
    SIO --> DB
    API -- emit events --> SIO
    SIO -- broadcast --> F
```

---

## 🔄 Core Queue Flow

```mermaid
flowchart TD
    A([Patient arrives]) --> B{How?}

    B -->|Online| C[Patient fills form on web]
    B -->|Offline| D[Receptionist registers walk-in]

    C --> E[POST /appointments/online]
    D --> F[POST /appointments/offline]

    E --> G["⚡ QueueService.bookAppointment()"]
    F --> G

    G --> H["🔒 Prisma Transaction START"]
    H --> I[Find or Create Patient by phone]
    I --> J["SELECT MAX tokenNumber WHERE doctorId + date FOR UPDATE"]
    J --> K[tokenNumber = max + 1]
    K --> L[INSERT Appointment + AuditLog]
    L --> M["🔒 Prisma Transaction COMMIT"]

    M --> N[Emit socket event: queue:updated]
    N --> O{All live clients update}

    O --> R[Reception sees new token]
    O --> D2[Doctor sees queue grow]
    O --> TV2[TV board shows next patients]

    M --> P[Return token number to patient]
    P --> Q[Patient sees: Token #7, ~25 min wait]
```

---

## 🗄️ Database Schema

```mermaid
erDiagram
    HOSPITAL ||--o{ DEPARTMENT : has
    HOSPITAL ||--o{ DOCTOR : employs
    HOSPITAL ||--o{ USER : staff
    HOSPITAL ||--o{ APPOINTMENT : hosts

    DEPARTMENT ||--o{ DOCTOR : contains

    DOCTOR ||--o{ APPOINTMENT : receives
    DOCTOR ||--o| USER : linked_to

    PATIENT ||--o{ APPOINTMENT : books

    APPOINTMENT ||--o{ AUDITLOG : tracked_by
    USER ||--o{ AUDITLOG : performs

    HOSPITAL {
        uuid id PK
        string name
        string address
        string phone
        datetime createdAt
    }

    DEPARTMENT {
        uuid id PK
        string name
        uuid hospitalId FK
    }

    DOCTOR {
        uuid id PK
        string name
        string specialization
        int avgConsultationMinutes
        uuid departmentId FK
        uuid hospitalId FK
    }

    USER {
        uuid id PK
        string email
        string passwordHash
        enum role "ADMIN|RECEPTIONIST|DOCTOR"
        uuid doctorId FK
        uuid hospitalId FK
    }

    PATIENT {
        uuid id PK
        string name
        string phone
        int age
        string gender
    }

    APPOINTMENT {
        uuid id PK
        int tokenNumber
        enum source "ONLINE|OFFLINE"
        enum status "WAITING|CALLED|IN_CONSULTATION|COMPLETED|SKIPPED|CANCELLED"
        date appointmentDate
        uuid patientId FK
        uuid doctorId FK
        uuid hospitalId FK
    }

    AUDITLOG {
        uuid id PK
        string action
        string notes
        uuid appointmentId FK
        uuid performedBy FK
    }
```

---

## 👥 User Roles & Permissions

```mermaid
graph LR
    subgraph Roles
        AD[👑 ADMIN]
        RC[🖥️ RECEPTIONIST]
        DR[👨‍⚕️ DOCTOR]
        PT[👤 PATIENT public]
    end

    AD -->|Full access| H[Manage Hospitals]
    AD -->|Full access| DEP[Manage Departments]
    AD -->|Full access| DOC[Manage Doctors]
    AD -->|Full access| USR[Manage Users]
    AD -->|View| ANA[Analytics Dashboard]

    RC -->|Create| OF[Offline Booking]
    RC -->|View| QUE[View Queue]
    RC -->|Edit| CAN[Cancel / Edit Tokens]

    DR -->|View| MQ[My Queue Today]
    DR -->|Action| CALL[Call Next Patient]
    DR -->|Action| START[Start Consultation]
    DR -->|Action| COMP[Complete Consultation]
    DR -->|Action| SKIP[Skip Patient]

    PT -->|Create| ON[Online Booking]
    PT -->|View| TKN[My Token + ETA]
    PT -->|View| DSP[Display Screen]
```

---

## ⏱️ Appointment Status Flow

```mermaid
stateDiagram-v2
    [*] --> WAITING : Token generated (online or offline)

    WAITING --> CALLED : Doctor clicks "Call Next"
    WAITING --> SKIPPED : Doctor skips
    WAITING --> CANCELLED : Reception cancels

    CALLED --> IN_CONSULTATION : Doctor clicks "Start"
    CALLED --> SKIPPED : Doctor skips
    CALLED --> CANCELLED : Reception cancels

    IN_CONSULTATION --> COMPLETED : Doctor clicks "Complete"

    SKIPPED --> WAITING : Doctor recalls patient

    COMPLETED --> [*]
    CANCELLED --> [*]
```

---

## ⚡ Real-time Architecture (Socket.IO)

```mermaid
sequenceDiagram
    participant D as Doctor Dashboard
    participant BE as Backend (Express)
    participant SIO as Socket.IO Server
    participant R as Reception
    participant TV as Display Screen

    Note over D,TV: All clients connect to Socket.IO on page load

    D->>SIO: join room: doctorId
    R->>SIO: join room: doctorId
    TV->>SIO: join room: doctorId

    D->>BE: POST /api/queue/call (call next patient)
    BE->>BE: Update DB: status = CALLED
    BE->>SIO: emit("token:called", { token, patient })
    BE->>SIO: emit("queue:updated", { doctorId, queue })

    SIO-->>D: queue:updated → refresh queue list
    SIO-->>R: queue:updated → refresh reception view
    SIO-->>TV: token:called → show on display board + audio chime
```

---

## 🏗️ How We Built This (12-Week Roadmap)

```mermaid
gantt
    title MediQueue Development Timeline
    dateFormat  YYYY-MM-DD
    section Planning
    PRD + User Stories           :done, 2026-01-01, 7d
    DB Design + ER Diagram       :done, 2026-01-08, 7d
    section Backend Foundation
    Auth + JWT + Roles           :done, 2026-01-15, 7d
    Hospital / Doctor APIs       :done, 2026-01-22, 7d
    section Queue Engine
    Token Generation (atomic)    :done, 2026-01-29, 7d
    Reception Dashboard API      :done, 2026-02-05, 7d
    section Frontend
    Doctor Dashboard             :done, 2026-02-12, 7d
    Patient Booking Interface    :done, 2026-02-19, 7d
    section Real-time
    Socket.IO Integration        :done, 2026-02-26, 7d
    ETA Engine + Display Screen  :done, 2026-03-05, 7d
    section Deployment
    Testing + Security           :done, 2026-03-12, 7d
    Vercel + Render Deploy       :done, 2026-03-19, 7d
```

---

## 🛠️ Tech Stack

| Layer | Technology | Why |
|---|---|---|
| Frontend | React 18 + Vite | Fast HMR, modern component model |
| Styling | Tailwind CSS | Utility-first, clean hospital UI |
| Routing | React Router v6 | SPA routing with protected routes |
| HTTP | Axios | Interceptors for JWT auto-inject |
| Backend | Node.js + Express | JS full-stack, fast to build |
| Validation | Zod | Type-safe request validation |
| Auth | JWT + bcrypt | Stateless, role-based |
| Real-time | Socket.IO | Bi-directional live queue updates |
| Database | PostgreSQL + Prisma | ACID transactions, safe token gen |
| Dev DB | SQLite | Zero-install local development |
| Deploy FE | Vercel | Free, automatic deployments |
| Deploy BE | Render | Free tier, PostgreSQL add-on |

---

## 📁 Project Structure

```
mediqueue/
│
├── frontend/                     # React + Vite app
│   └── src/
│       ├── pages/                # Login, Reception, Doctor, Admin, Booking, Display
│       ├── components/           # QueueTable, TokenCard, PatientForm, etc.
│       ├── hooks/                # useQueue (real-time), useSocket
│       ├── services/             # Axios API calls per domain
│       ├── contexts/             # AuthContext (JWT + role state)
│       └── lib/                  # axios.js (interceptors), socket.js
│
├── backend/                      # Node.js + Express API
│   ├── prisma/
│   │   ├── schema.prisma         # DB schema (7 models)
│   │   └── seed.js               # Sample hospital + doctors + patients
│   └── src/
│       ├── controllers/          # Route handlers (8 modules)
│       ├── routes/               # Express routers (9 files)
│       ├── services/
│       │   ├── queue.service.js  # ⚡ Core queue + token engine
│       │   └── eta.service.js    # Wait time calculations
│       ├── middleware/           # auth.js, errorHandler.js, validate.js
│       └── sockets/              # queue.socket.js (Socket.IO events)
│
└── docs/
    ├── PRD.md                    # Product Requirements Document
    └── database-design.md        # Schema + decisions
```

---

## 🚀 Running Locally

### Option A — Direct (No Docker needed)
```bash
# 1. Clone
git clone https://github.com/YOUR_USERNAME/mediqueue.git
cd mediqueue

# 2. Backend
cd backend
npm install
npx prisma db push        # creates SQLite dev.db
node prisma/seed.js       # loads sample data
npm run dev               # starts on :3000

# 3. Frontend (new terminal)
cd ../frontend
npm install
npm run dev               # starts on :5173
```

### Option B — Docker (Recommended for production parity)
> Requires Docker Desktop + WSL2
```bash
docker-compose up --build
```

### 🔑 Default Credentials
| Role | Email | Password |
|---|---|---|
| Admin | `admin@mediqueue.com` | `Admin@123` |
| Receptionist | `reception@mediqueue.com` | `Reception@123` |
| Doctor (Cardiology) | `dr.jenkins@mediqueue.com` | `Doctor@123` |
| Doctor (General) | `dr.kumar@mediqueue.com` | `Doctor@123` |

---

## 🌐 API Reference

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/login` | Public | Login, receive JWT |
| POST | `/api/auth/register` | ADMIN | Create staff account |
| GET | `/api/hospitals` | ADMIN | List hospitals |
| GET | `/api/doctors` | Staff | List doctors |
| POST | `/api/appointments/online` | Public | Online booking |
| POST | `/api/appointments/offline` | RECEPTIONIST | Walk-in registration |
| GET | `/api/queues/:doctorId` | Staff | Full queue today |
| GET | `/api/queues/:doctorId/status` | Public | Current token + ETA |
| POST | `/api/queues/:id/call` | DOCTOR | Call patient |
| POST | `/api/queues/:id/complete` | DOCTOR | Complete consultation |
| GET | `/api/analytics/daily` | ADMIN | Daily stats |

---

## 📡 Socket.IO Events

| Event | Direction | Payload |
|---|---|---|
| `join:queue` | Client → Server | `{ doctorId }` |
| `queue:updated` | Server → Client | `{ doctorId, action, tokenNumber }` |
| `token:called` | Server → Client | `{ tokenNumber, patientName, doctorName }` |

---

## 📊 Key Design Decisions

### 1. Atomic Token Generation
Both online and offline booking call the **same internal service** using a **Prisma transaction** to prevent race conditions:
```
Online Booking  ──┐
                  ├──► QueueService.bookAppointment() ──► Prisma TX ──► PostgreSQL
Offline Booking ──┘
```
This guarantees **no duplicate tokens** even if 100 patients book simultaneously.

### 2. SQLite for Dev, PostgreSQL for Production
- Local: `DATABASE_URL="file:./dev.db"` → zero install, instant start
- Production: PostgreSQL on Render → full ACID, concurrent safety

### 3. Role-Based Access Control
Every API route is protected by `authenticate` + `authorize(roles)` middleware. Frontend uses `ProtectedRoute` component to guard pages.

---

## 🤝 Contributing

This project is part of a learning journey building a real-world SaaS product. See the [12-week roadmap](#️-how-we-built-this-12-week-roadmap) above.

```
PRs welcome! Please open an issue first for major changes.
```

---

## 📄 License

MIT © 2026 MediQueue
