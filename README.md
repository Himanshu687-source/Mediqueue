<div align="center">

# 🏥 MediQueue

### Smart Hospital Queue Management System

**Eliminate physical waiting queues in hospitals.**
One shared token system for online and offline patients, real-time dashboards, and a live TV display screen.

[![Live Frontend](https://img.shields.io/badge/Frontend-Vercel-black?style=for-the-badge&logo=vercel)](https://mediqueue.vercel.app)
[![Live Backend](https://img.shields.io/badge/Backend-Render-purple?style=for-the-badge&logo=render)](https://mediqueue-backend.onrender.com/api/health)
[![CI/CD](https://img.shields.io/badge/CI%2FCD-GitHub_Actions-blue?style=for-the-badge&logo=githubactions)](https://github.com/Himanshu687-source/Mediqueue/actions)
[![License](https://img.shields.io/badge/License-MIT-green?style=for-the-badge)](LICENSE)

</div>

---

## 📖 Table of Contents

1. [The Problem We Solve](#-the-problem-we-solve)
2. [How MediQueue Works — Simple Explanation](#-how-mediqueue-works--simple-explanation)
3. [System Architecture](#-system-architecture)
4. [Core Queue Flow](#-core-queue-flow-the-heart-of-the-product)
5. [Database Design](#-database-design)
6. [User Roles & Permissions](#-user-roles--permissions)
7. [Appointment Status Flow](#-appointment-status-flow)
8. [Real-time Architecture](#-real-time-architecture-socketio)
9. [API Design](#-api-design)
10. [Tech Stack & Why](#%EF%B8%8F-tech-stack--why-we-chose-each-technology)
11. [Project Structure](#-project-structure-explained)
12. [How We Built It — 12-Week Journey](#-how-we-built-it--12-week-journey)
13. [Running Locally](#-running-locally)
14. [Deployment Guide](#-deployment-guide)
15. [Key Design Decisions](#-key-design-decisions)
16. [Contributing](#-contributing)

---

## 😤 The Problem We Solve

Imagine going to a government hospital in India. You arrive at 7 AM. You take a physical token slip. You sit and wait. And wait. 3 hours later, the doctor calls you — only to say come back tomorrow.

**This is the daily reality for millions of patients.**

MediQueue fixes this:

| Before MediQueue | After MediQueue |
|---|---|
| Stand in queue for 2–3 hours | Book from home, arrive on time |
| No idea when your turn is | Real-time ETA on your phone |
| Receptionists manually track queues | Auto-managed queue per doctor |
| Doctor has no digital visibility | Doctor dashboard with full queue |
| No record of cancellations/changes | Full audit trail of every action |

---

## 💡 How MediQueue Works — Simple Explanation

Think of it like a **smart token machine** that works both online and at the hospital desk.

```
PATIENT AT HOME                    WALK-IN PATIENT
      │                                   │
      │  "I want to see Dr. Kumar"        │  "Register this patient"
      │  Books online from phone          │  Receptionist types it in
      ▼                                   ▼
  ┌─────────────────────────────────────────────┐
  │         SHARED QUEUE ENGINE                 │
  │                                             │
  │  Token #7 generated atomically              │
  │  (same system handles both)                 │
  └─────────────────────────────────────────────┘
              │
    ┌─────────┴──────────┐
    │                    │
    ▼                    ▼
Patient sees:        Receptionist     Doctor sees:      TV Display:
"Token #7           sees full        "7 patients       "Now Serving: 4
 ~35 min wait"      queue list        waiting"          Next: 5, 6, 7"
```

**Four interfaces, one shared system.**

---

## 🗺️ System Architecture

This diagram shows how every part of MediQueue connects together:

```mermaid
graph TB
    subgraph Users["👥 Who Uses MediQueue"]
        P["🧑 Patient<br/>(public, no login)"]
        R["🖥️ Receptionist<br/>(staff login)"]
        D["👨‍⚕️ Doctor<br/>(staff login)"]
        TV["📺 Display Screen<br/>(public, no login)"]
        A["⚙️ Admin<br/>(staff login)"]
    end

    subgraph FE["Frontend — React + Vite<br/>Deployed on Vercel"]
        LP[Login Page]
        PB[Patient Booking Page]
        RD[Reception Dashboard]
        DD[Doctor Dashboard]
        AP[Admin Panel]
        DS[Display Screen]
    end

    subgraph BE["Backend — Node.js + Express<br/>Deployed on Render"]
        API["REST API<br/>Port 3000"]
        SIO["Socket.IO Server<br/>(real-time events)"]
        AUTH["JWT Auth<br/>Middleware"]
        QS["Queue Service<br/>(core logic)"]
        ETA["ETA Calculator"]
    end

    subgraph DB["Database"]
        PG[("PostgreSQL<br/>via Prisma ORM")]
    end

    P --> PB
    R --> RD
    D --> DD
    TV --> DS
    A --> AP
    R & D & A --> LP

    PB & RD & DD & AP --> API
    DS & PB --> API
    PB & RD & DD & DS --> SIO

    API --> AUTH
    AUTH --> QS
    QS --> ETA
    QS --> PG
    QS --> SIO
    SIO -.->|"Live events"| FE
```

**Key insight:** The frontend talks to the backend via two channels:
- **HTTP (REST API)** — for fetching data, creating bookings, performing actions
- **WebSocket (Socket.IO)** — for real-time updates (queue changes, token calls)

---

## 🔄 Core Queue Flow: The Heart of the Product

This is the most important diagram. Both online and offline bookings go through **exactly the same internal service**. This is what prevents duplicate tokens.

```mermaid
flowchart TD
    START([A patient needs to see a doctor]) --> CHANNEL{How does<br/>booking happen?}

    CHANNEL -->|Patient books online<br/>from home/phone| ONLINE[Patient fills form:<br/>Name, Phone, Age, Doctor]
    CHANNEL -->|Walk-in at hospital| OFFLINE[Receptionist registers<br/>patient at front desk]

    ONLINE --> API_ON[POST /api/appointments/online]
    OFFLINE --> API_OFF[POST /api/appointments/offline]

    API_ON --> SAME_SERVICE
    API_OFF --> SAME_SERVICE

    SAME_SERVICE["⚡ QueueService.bookAppointment()
    ━━━━━━━━━━━━━━━━━━━━━━━━
    THIS is the shared queue engine.
    Both routes call this same function."]

    SAME_SERVICE --> TX_START["🔒 DATABASE TRANSACTION STARTS
    (Prisma Interactive Transaction)
    ━━━━━━━━━━━━━━━━━━━━━━━━━━━
    Nothing can interfere until it ends"]

    TX_START --> FIND_PATIENT{Patient already<br/>in system?}

    FIND_PATIENT -->|Yes - found by phone| UPDATE_P[Update name/age if changed]
    FIND_PATIENT -->|No - new patient| CREATE_P[Create new patient record]

    UPDATE_P --> GET_MAX
    CREATE_P --> GET_MAX

    GET_MAX["SELECT MAX(tokenNumber)
    WHERE doctorId = ?
    AND appointmentDate = TODAY
    AND status != 'CANCELLED'
    ━━━━━━━━━━━━━━━━━━━━━━━━
    Gets the highest existing token"]

    GET_MAX --> CALC["tokenNumber = max + 1
    ━━━━━━━━━━━━━━━━━━━━━━━
    If no tokens yet → token #1
    If max is 6 → token #7"]

    CALC --> INSERT["INSERT into Appointment
    + INSERT into AuditLog
    ━━━━━━━━━━━━━━━━━━━━━━
    Both happen atomically"]

    INSERT --> TX_END["🔒 TRANSACTION COMMITS
    ━━━━━━━━━━━━━━━━━━━━━
    Token is now permanent in DB"]

    TX_END --> SOCKET["Emit socket event:
    queue:updated → doctor room"]

    SOCKET --> NOTIFY{All connected<br/>clients notified}

    NOTIFY --> R_UPDATE["🖥️ Reception sees<br/>new patient in queue"]
    NOTIFY --> D_UPDATE["👨‍⚕️ Doctor dashboard<br/>queue count increases"]
    NOTIFY --> TV_UPDATE["📺 Display screen<br/>updates next patients"]

    TX_END --> ETA_CALC["Calculate ETA:
    position × avgConsultationMinutes"]

    ETA_CALC --> RESPONSE["Return to patient:
    ✅ Token #7
    📍 Position: 7th in queue
    ⏱️ Est. wait: ~35 minutes"]

    style SAME_SERVICE fill:#1e40af,color:#fff,stroke:#1e40af
    style TX_START fill:#065f46,color:#fff,stroke:#065f46
    style TX_END fill:#065f46,color:#fff,stroke:#065f46
```

**Why transactions matter:** If 50 patients book simultaneously, without a transaction, they might all read MAX=6 at the same time and all get token #7. The Prisma transaction locks the query so only one can run at a time — guaranteeing unique tokens.

---

## 🗄️ Database Design

Every table, every relationship, explained:

```mermaid
erDiagram
    HOSPITAL ||--o{ DEPARTMENT : "has many"
    HOSPITAL ||--o{ DOCTOR : "employs"
    HOSPITAL ||--o{ USER : "has staff"
    HOSPITAL ||--o{ APPOINTMENT : "hosts"

    DEPARTMENT ||--o{ DOCTOR : "contains"

    DOCTOR ||--o{ APPOINTMENT : "receives"
    DOCTOR ||--o| USER : "linked to account"

    PATIENT ||--o{ APPOINTMENT : "makes"

    APPOINTMENT ||--o{ AUDITLOG : "tracked by"
    USER ||--o{ AUDITLOG : "performs actions"

    HOSPITAL {
        uuid id PK "Primary key"
        string name "e.g. City General Hospital"
        string address "Full address"
        string phone "Contact number"
        datetime createdAt
        datetime updatedAt
    }

    DEPARTMENT {
        uuid id PK
        string name "e.g. Cardiology"
        uuid hospitalId FK "Which hospital"
    }

    DOCTOR {
        uuid id PK
        string name "Dr. Sarah Jenkins"
        string specialization "Senior Cardiologist"
        int avgConsultationMinutes "Used for ETA calc — default 10"
        uuid departmentId FK
        uuid hospitalId FK
    }

    USER {
        uuid id PK "Staff account"
        string email "Login email"
        string passwordHash "bcrypt hashed"
        enum role "ADMIN or RECEPTIONIST or DOCTOR"
        uuid doctorId FK "Only set if role=DOCTOR"
        uuid hospitalId FK "Which hospital they belong to"
    }

    PATIENT {
        uuid id PK
        string name
        string phone "Used to identify returning patients"
        int age
        string gender
    }

    APPOINTMENT {
        uuid id PK
        int tokenNumber "e.g. 7 — unique per doctor per day"
        enum source "ONLINE or OFFLINE"
        enum status "WAITING CALLED IN_CONSULTATION COMPLETED SKIPPED CANCELLED"
        date appointmentDate "Date of appointment (today usually)"
        uuid patientId FK
        uuid doctorId FK
        uuid hospitalId FK
    }

    AUDITLOG {
        uuid id PK
        string action "e.g. TOKEN_GENERATED, STATUS_CALLED"
        string notes "Human readable description"
        uuid appointmentId FK "Which appointment"
        uuid performedBy FK "Which staff member"
        datetime createdAt
    }
```

**Design decisions explained:**
- **Patient identified by phone** — returning patients aren't duplicated, their history is preserved
- **AuditLog** — every status change is logged with who did it and when. Essential for hospital accountability
- **avgConsultationMinutes per doctor** — different doctors have different consultation speeds (Dr. Jenkins takes 15 min, Dr. Kumar takes 10 min). ETA is calculated accordingly
- **appointmentDate** — tokens reset to #1 every day. Dr. Kumar's Token #5 today is different from Token #5 tomorrow

---

## 👥 User Roles & Permissions

MediQueue has 4 user types. 3 require login, 1 is public:

```mermaid
graph TD
    subgraph PUBLIC["🌐 Public (No Login Required)"]
        PT_BOOK["Patient\n────────────────\n✅ Book online appointment\n✅ View token status\n✅ See ETA\n✅ View display screen"]
    end

    subgraph STAFF["🔐 Staff (Login Required)"]
        ADMIN["👑 ADMIN\n────────────────\n✅ Create hospitals\n✅ Add departments\n✅ Register doctors\n✅ Create staff accounts\n✅ View analytics\n✅ Everything below"]

        RECEP["🖥️ RECEPTIONIST\n────────────────\n✅ Register walk-in patients\n✅ Generate offline tokens\n✅ View full queue\n✅ Cancel appointments\n✅ Edit bookings\n❌ Cannot manage doctors"]

        DOCTOR["👨‍⚕️ DOCTOR\n────────────────\n✅ View their own queue\n✅ Call next patient\n✅ Start consultation\n✅ Complete consultation\n✅ Skip patient\n✅ Recall skipped patient\n❌ Cannot see other doctors' queues"]
    end

    ADMIN -->|manages| RECEP
    ADMIN -->|manages| DOCTOR
```

**How roles are enforced:**
- **Backend:** Every API route has `authenticate` middleware (verifies JWT) + `authorize(['ADMIN', 'RECEPTIONIST'])` middleware (checks role)
- **Frontend:** `ProtectedRoute` component wraps every page — redirects to login if wrong role tries to access

---

## ⏱️ Appointment Status Flow

An appointment moves through these states in order:

```mermaid
stateDiagram-v2
    direction LR

    [*] --> WAITING : Token generated\n(online or offline booking)

    WAITING --> CALLED : Doctor clicks\n"Call Next Patient"
    WAITING --> SKIPPED : Doctor skips\nthis patient
    WAITING --> CANCELLED : Reception cancels\n(patient left, error, etc.)

    CALLED --> IN_CONSULTATION : Doctor clicks\n"Start Consultation"
    CALLED --> SKIPPED : Patient didn't\nshow up at door
    CALLED --> CANCELLED : Reception cancels

    IN_CONSULTATION --> COMPLETED : Doctor clicks\n"Complete" after seeing patient

    SKIPPED --> WAITING : Doctor "Recalls"\npatient back to queue

    COMPLETED --> [*] : Done for today
    CANCELLED --> [*] : Removed from queue

    note right of WAITING
        Patient is physically
        waiting in the waiting room
    end note

    note right of IN_CONSULTATION
        Patient is currently
        inside the doctor's room
    end note
```

**Why SKIPPED → WAITING (recall)?** Sometimes a patient steps out momentarily when called. The doctor can mark them as SKIPPED and move on. When the patient returns, reception can "recall" them back to WAITING so they don't lose their place entirely.

---

## ⚡ Real-time Architecture (Socket.IO)

This explains exactly how live updates work across all 4 interfaces simultaneously:

```mermaid
sequenceDiagram
    participant P as 🧑 Patient Browser
    participant R as 🖥️ Reception
    participant D as 👨‍⚕️ Doctor Dashboard
    participant TV as 📺 Display Screen
    participant BE as 🖥️ Backend Server
    participant DB as 🗄️ PostgreSQL

    Note over P,DB: ── On Page Load: Everyone joins doctor's room ──

    R->>BE: socket.emit("join:queue", { doctorId })
    D->>BE: socket.emit("join:queue", { doctorId })
    TV->>BE: socket.emit("join:queue", { doctorId })
    P->>BE: socket.emit("join:queue", { doctorId })
    BE-->>R: Joined room "doctor:abc123"
    BE-->>D: Joined room "doctor:abc123"
    BE-->>TV: Joined room "doctor:abc123"
    BE-->>P: Joined room "doctor:abc123"

    Note over P,DB: ── Patient books online ──

    P->>BE: POST /api/appointments/online
    BE->>DB: Transaction: generate token #7
    DB-->>BE: Token #7 created
    BE->>BE: QueueService emits events
    BE-->>P: { token: 7, position: 7, eta: "35 min" }
    BE-->>R: socket: "queue:updated" → show token #7
    BE-->>D: socket: "queue:updated" → queue count +1
    BE-->>TV: socket: "queue:updated" → update next patients

    Note over P,DB: ── Doctor calls next patient ──

    D->>BE: POST /api/queues/:id/call
    BE->>DB: UPDATE status = CALLED
    DB-->>BE: Updated
    BE-->>D: socket: "queue:updated"
    BE-->>R: socket: "queue:updated" → show CALLED badge
    BE-->>TV: socket: "token:called" → 🔔 CHIME + show token on screen
    BE-->>P: socket: "token:called" → "Your token is being called!"
```

**What "rooms" are:** Socket.IO groups clients into rooms. When you visit the display screen for Dr. Kumar, you join `"doctor:abc123"` room. All events for Dr. Kumar go only to that room — not to Dr. Jenkins' clients. This is how multiple doctor queues run simultaneously without interfering.

---

## 🌐 API Design

All endpoints follow the same response format:
```json
// Success
{ "success": true, "data": { ... } }

// Error
{ "success": false, "error": "Human readable message" }
```

### Complete API Reference

| Method | Endpoint | Who Can Call | What It Does |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Login with email/password, receive JWT |
| `POST` | `/api/auth/register` | ADMIN | Create new staff account |
| `GET` | `/api/auth/me` | Any staff | Get current logged-in user info |
| `GET` | `/api/hospitals` | ADMIN | List all hospitals |
| `POST` | `/api/hospitals` | ADMIN | Create a new hospital |
| `GET` | `/api/departments` | Staff | List departments (filtered by hospital) |
| `POST` | `/api/departments` | ADMIN | Create a department |
| `GET` | `/api/doctors` | Public | List doctors (for booking form) |
| `POST` | `/api/doctors` | ADMIN | Add a doctor |
| `PATCH` | `/api/doctors/:id` | ADMIN | Update doctor info |
| `GET` | `/api/patients` | Staff | Search patients |
| `POST` | `/api/patients` | Staff | Register a patient |
| `GET` | `/api/patients/:id` | Staff | Get patient details |
| `POST` | `/api/appointments/online` | Public | **Patient books online** |
| `POST` | `/api/appointments/offline` | RECEPTIONIST | **Receptionist registers walk-in** |
| `DELETE` | `/api/appointments/:id` | RECEPTIONIST | Cancel appointment |
| `GET` | `/api/queues/:doctorId` | Staff | Full queue for a doctor today |
| `GET` | `/api/queues/:doctorId/status` | Public | Currently serving token + ETA |
| `POST` | `/api/queues/:id/call` | DOCTOR | Call a patient |
| `POST` | `/api/queues/:id/start` | DOCTOR | Start consultation |
| `POST` | `/api/queues/:id/complete` | DOCTOR | Complete consultation |
| `POST` | `/api/queues/:id/skip` | DOCTOR | Skip patient |
| `POST` | `/api/queues/:id/recall` | DOCTOR | Recall skipped patient |
| `GET` | `/api/analytics/daily` | ADMIN | Today's stats per doctor |
| `GET` | `/api/health` | Public | Health check (for deployment) |

### Socket.IO Events

| Event | Direction | Who Listens | What It Means |
|---|---|---|---|
| `join:queue` | Client → Server | — | Subscribe to a doctor's queue room |
| `queue:updated` | Server → Client | Reception, Doctor, Display | Queue changed (new booking, status change) |
| `token:called` | Server → Client | Display Screen, Patient | A specific token was called — trigger chime |

---

## 🛠️ Tech Stack & Why We Chose Each Technology

```mermaid
graph LR
    subgraph Frontend
        R[React 18] -->|component model| UI[Rich UI]
        V[Vite] -->|fast builds| DX[Great DX]
        TW[Tailwind CSS] -->|utility classes| STYLE[Clean Styling]
        RR[React Router v6] -->|SPA routing| NAV[Navigation]
        AX[Axios] -->|HTTP client| HTTP[API Calls]
        SC[Socket.IO Client] -->|websocket| RT[Real-time]
    end

    subgraph Backend
        NJ[Node.js] -->|JS everywhere| FULL[Full-stack JS]
        EX[Express.js] -->|minimal framework| API2[REST API]
        ZD[Zod] -->|schema validation| SAFE[Type Safety]
        JWT[JWT + bcrypt] -->|stateless auth| AUTH[Authentication]
        SI[Socket.IO] -->|websocket server| RT2[Real-time]
    end

    subgraph Database
        PR[Prisma ORM] -->|type-safe queries| DB[Database Access]
        PG[PostgreSQL] -->|ACID transactions| SAFE2[Safe Token Gen]
    end

    subgraph Deploy
        VCL[Vercel] -->|frontend hosting| LIVE_FE[Live Frontend]
        RND[Render] -->|backend hosting| LIVE_BE[Live Backend]
        GH[GitHub Actions] -->|CI/CD| AUTO[Auto Deploy]
        DC[Docker Compose] -->|local dev| LOCAL[Local Setup]
    end
```

**Why each choice:**

| Technology | Why This, Not That |
|---|---|
| **React** | Component model perfect for 4 different dashboards sharing common components |
| **Vite** | 10x faster than Create React App. Instant hot reload during development |
| **Tailwind** | Write styles without leaving JSX. No CSS file bloat |
| **Express.js** | Minimal — we control everything. No magic, easy to debug |
| **Zod** | Validates API request bodies at runtime. Catches invalid data before it hits the DB |
| **Prisma** | Type-safe DB queries. Auto-generates client from schema. Best-in-class transactions |
| **PostgreSQL** | ACID transactions essential for atomic token generation. SQLite can't handle concurrent writes reliably |
| **Socket.IO** | Handles WebSocket with automatic fallbacks (polling). Works behind proxies |
| **JWT** | Stateless auth — backend doesn't need to store sessions. Any server instance can verify any token |
| **Vercel** | Free frontend hosting with global CDN. Auto-deploys on git push |
| **Render** | Free Node.js + PostgreSQL hosting. Simpler than AWS for MVP |

---

## 📁 Project Structure Explained

```
mediqueue/
│
├── 📄 README.md              ← You are here
├── 📄 docker-compose.yml     ← Local dev: starts Postgres + Backend + Frontend
├── 📄 render.yaml            ← One-click Render deployment config
├── 📄 vercel.json            ← Vercel frontend deployment config
├── 📄 .env.example           ← Template for environment variables
├── 📄 .gitignore             ← What NOT to commit (secrets, node_modules)
│
├── 📂 .github/
│   └── 📂 workflows/
│       └── 📄 ci.yml         ← GitHub Actions: test + build on every push
│
├── 📂 docs/
│   ├── 📄 PRD.md             ← Product Requirements Document
│   ├── 📄 database-design.md ← Schema decisions explained
│   └── 📄 DEPLOYMENT.md      ← Step-by-step deploy guide
│
├── 📂 backend/               ← Node.js + Express API
│   ├── 📄 Dockerfile
│   ├── 📄 package.json
│   │
│   ├── 📂 prisma/
│   │   ├── 📄 schema.prisma  ← DATABASE SCHEMA (source of truth)
│   │   └── 📄 seed.js        ← Sample data loader
│   │
│   └── 📂 src/
│       ├── 📄 app.js         ← Server entry point (Express + Socket.IO setup)
│       │
│       ├── 📂 config/
│       │   ├── 📄 database.js ← Prisma singleton (one DB connection)
│       │   └── 📄 env.js      ← Environment variable loader
│       │
│       ├── 📂 middleware/
│       │   ├── 📄 auth.js         ← JWT verification + role checking
│       │   ├── 📄 errorHandler.js ← Catches all errors, formats response
│       │   └── 📄 validate.js     ← Zod schema validator for request bodies
│       │
│       ├── 📂 routes/        ← URL definitions (which URL → which controller)
│       │   ├── 📄 index.js           ← Master router (/api/health here)
│       │   ├── 📄 auth.routes.js
│       │   ├── 📄 appointment.routes.js
│       │   ├── 📄 queue.routes.js
│       │   └── ...
│       │
│       ├── 📂 controllers/   ← Request handlers (parse input, call service, send response)
│       │   ├── 📄 appointment.controller.js
│       │   ├── 📄 queue.controller.js
│       │   └── ...
│       │
│       ├── 📂 services/      ← BUSINESS LOGIC LIVES HERE
│       │   ├── 📄 queue.service.js  ← ⚡ Core queue engine + atomic token gen
│       │   ├── 📄 eta.service.js    ← Wait time calculation
│       │   └── 📄 auth.service.js   ← Password hashing + JWT signing
│       │
│       └── 📂 sockets/
│           └── 📄 queue.socket.js  ← Socket.IO room management + event emitters
│
└── 📂 frontend/              ← React + Vite app
    ├── 📄 vite.config.js     ← Dev proxy (/api → backend:3000)
    ├── 📄 tailwind.config.js ← Hospital color palette
    │
    └── 📂 src/
        ├── 📄 App.jsx         ← Route definitions + protected route wrappers
        ├── 📄 main.jsx        ← React entry point
        │
        ├── 📂 lib/
        │   ├── 📄 axios.js    ← Axios instance with auto JWT header injection
        │   └── 📄 socket.js   ← Socket.IO client singleton
        │
        ├── 📂 contexts/
        │   └── 📄 AuthContext.jsx  ← Global auth state (user, token, role)
        │
        ├── 📂 hooks/
        │   ├── 📄 useQueue.js  ← Real-time queue hook (subscribes + fetches)
        │   └── 📄 useSocket.js ← Generic socket event listener hook
        │
        ├── 📂 services/       ← All Axios API call functions
        │   ├── 📄 auth.service.js
        │   ├── 📄 queue.service.js
        │   ├── 📄 appointment.service.js
        │   └── 📄 doctor.service.js
        │
        ├── 📂 components/     ← Reusable UI pieces
        │   ├── 📄 QueueTable.jsx   ← Sortable, filterable queue list
        │   ├── 📄 TokenCard.jsx    ← Token slip with ETA + print button
        │   ├── 📄 PatientForm.jsx  ← Booking form (online + offline)
        │   ├── 📄 StatusBadge.jsx  ← Colored status pill (WAITING/CALLED/etc)
        │   ├── 📄 Navbar.jsx       ← Top nav with live pulse indicator
        │   ├── 📄 Layout.jsx       ← Page wrapper
        │   └── 📄 ProtectedRoute.jsx ← Route guard (checks JWT + role)
        │
        └── 📂 pages/          ← One file per screen
            ├── 📄 Login.jsx              ← Login with 1-click demo buttons
            ├── 📄 PatientBooking.jsx     ← Public booking + token tracking
            ├── 📄 ReceptionDashboard.jsx ← Walk-in registration + queue view
            ├── 📄 DoctorDashboard.jsx    ← Doctor's queue controls
            ├── 📄 AdminPanel.jsx         ← Hospital/doctor/user management
            └── 📄 DisplayScreen.jsx      ← TV board with audio chime
```

---

## 🗓️ How We Built It — 12-Week Journey

```mermaid
gantt
    title MediQueue — 12-Week Build Timeline
    dateFormat  YYYY-MM-DD
    section 📋 Planning
    PRD + User Stories           :done, p1, 2026-01-01, 7d
    DB Design + ER Diagram       :done, p2, 2026-01-08, 7d

    section 🔐 Backend Foundation
    Auth System (JWT + bcrypt)   :done, b1, 2026-01-15, 7d
    Hospital / Doctor APIs       :done, b2, 2026-01-22, 7d

    section ⚡ Queue Engine
    Atomic Token Generation      :done, q1, 2026-01-29, 7d
    Reception Dashboard API      :done, q2, 2026-02-05, 7d

    section 🎨 Frontend
    Doctor Dashboard             :done, f1, 2026-02-12, 7d
    Patient Booking Interface    :done, f2, 2026-02-19, 7d

    section 📡 Real-time
    Socket.IO Integration        :done, r1, 2026-02-26, 7d
    ETA Engine + Display Screen  :done, r2, 2026-03-05, 7d

    section 🚀 Production
    Testing + Security Audit     :done, t1, 2026-03-12, 7d
    Vercel + Render Deployment   :done, d1, 2026-03-19, 7d
```

**Philosophy we followed:**
> *"Learn only what the next feature requires. Build one feature at a time. Never start the frontend before the backend route is tested."*

**Build order matters.** We built in this exact sequence:
1. Database schema first (everything depends on this)
2. Auth system (every API needs it)
3. CRUD APIs (hospitals, doctors, patients)
4. Queue engine (the core product)
5. Frontend pages (after all APIs existed)
6. Real-time layer (layered on top of working system)

---

## 🚀 Running Locally

### Option A — Docker (Recommended, production-identical)

> **Prerequisite:** Docker Desktop with WSL2
> ```powershell
> # Run as Administrator
> wsl --install --no-distribution
> # Restart PC → Open Docker Desktop
> ```

```bash
git clone https://github.com/Himanshu687-source/Mediqueue.git
cd Mediqueue
docker-compose up --build
```

That's it. Docker starts:
- PostgreSQL on port 5432
- Backend API on port 3000
- Frontend on port 5173

### Option B — Direct Node.js (No Docker needed)

```bash
git clone https://github.com/Himanshu687-source/Mediqueue.git
cd Mediqueue

# Terminal 1: Backend
cd backend
npm install
npx prisma db push          # Creates SQLite database
node prisma/seed.js         # Loads sample data
npm run dev                 # Starts on http://localhost:3000

# Terminal 2: Frontend
cd frontend
npm install
npm run dev                 # Starts on http://localhost:5173
```

### 🔑 Login Credentials (pre-seeded)

| Role | Email | Password | Access |
|---|---|---|---|
| 👑 Admin | `admin@mediqueue.com` | `Admin@123` | Full system |
| 🖥️ Receptionist | `reception@mediqueue.com` | `Reception@123` | Queue + walk-ins |
| 👨‍⚕️ Dr. Jenkins | `dr.jenkins@mediqueue.com` | `Doctor@123` | Cardiology queue |
| 👨‍⚕️ Dr. Kumar | `dr.kumar@mediqueue.com` | `Doctor@123` | General Medicine queue |

> 💡 The Login page has **one-click demo login buttons** — no typing needed!

### 🌐 App URLs

| Screen | URL | Login Required |
|---|---|---|
| Patient Booking | http://localhost:5173/book | ❌ Public |
| TV Display Screen | http://localhost:5173/display | ❌ Public |
| Staff Login | http://localhost:5173/login | — |
| Reception Dashboard | http://localhost:5173/reception | ✅ RECEPTIONIST |
| Doctor Dashboard | http://localhost:5173/doctor | ✅ DOCTOR |
| Admin Panel | http://localhost:5173/admin | ✅ ADMIN |
| API Health Check | http://localhost:3000/api/health | ❌ Public |

---

## 🌍 Deployment Guide

### Backend → Render (Free tier)

```
1. render.com → New Web Service → Connect GitHub → Himanshu687-source/Mediqueue
2. Root Directory: backend
3. Build Command: npm install && npx prisma generate && npx prisma db push && node prisma/seed.js
4. Start Command: npm start
5. Add PostgreSQL: New + → PostgreSQL → mediqueue-db
6. Set env vars (see docs/DEPLOYMENT.md)
```

### Frontend → Vercel (Free tier)

```
1. vercel.com → Add New Project → Import Himanshu687-source/Mediqueue
2. Root Directory: frontend
3. Add: VITE_API_BASE_URL = https://your-render-url.onrender.com/api
4. Add: VITE_SOCKET_URL = https://your-render-url.onrender.com
5. Deploy
```

**Full step-by-step guide:** [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md)

---

## 🔑 Key Design Decisions

### 1. Why One Queue Service for Online + Offline?

```
❌ Bad approach:          ✅ Our approach:
OnlineController          OnlineController ──┐
  → creates token                            ├──► QueueService.bookAppointment()
                                             │      └──► atomic token generation
OfflineController         OfflineController ─┘
  → creates token
  (duplicate logic, risk of inconsistency)
```

A single source of truth prevents bugs where online and offline counters drift apart.

### 2. Why Prisma Transactions for Token Generation?

Without transaction:
```
Time 0: Patient A reads MAX = 6
Time 0: Patient B reads MAX = 6  ← same time!
Time 1: Patient A inserts token #7
Time 1: Patient B inserts token #7  ← DUPLICATE TOKEN! 🔴
```

With Prisma transaction:
```
Time 0: Patient A starts transaction, locks row
Time 0: Patient B starts transaction, WAITS
Time 1: Patient A reads MAX = 6, inserts #7, commits
Time 2: Patient B reads MAX = 7, inserts #8, commits  ← Correct ✅
```

### 3. Why SQLite for Dev and PostgreSQL for Production?

SQLite = zero-install local development. Any developer can clone and run in 2 minutes.
PostgreSQL = production-grade concurrent writes. Essential for a real hospital.

Prisma makes switching between them trivial — just change one line in `schema.prisma`.

---

## 📊 Sample Data (Pre-loaded)

When you run `node prisma/seed.js`, this data is created:

**City General Hospital**
- 2 Departments: General Medicine, Cardiology
- 3 Doctors: Dr. Jenkins (Cardiology, 15 min/patient), Dr. Kumar (General, 10 min/patient), Dr. Watson (General, 12 min/patient)
- 4 Staff accounts: 1 Admin, 1 Receptionist, 2 Doctors
- 5 Patients
- 10 Appointments today in various statuses (COMPLETED, IN_CONSULTATION, CALLED, WAITING, SKIPPED) — so dashboards load with real-looking data immediately

---

## 🤝 Contributing

This project is part of a real-world SaaS learning journey. Contributions welcome!

```bash
# Fork the repo
git checkout -b feature/your-feature-name
git commit -m "feat: add your feature"
git push origin feature/your-feature-name
# Open a Pull Request
```

**Planned next features:**
- [ ] SMS notifications when token is called (Twilio)
- [ ] Multi-language support (Hindi, regional languages)
- [ ] Analytics dashboard with charts
- [ ] Monthly subscription billing (Razorpay)
- [ ] Mobile app (React Native)

---

## 📄 License

MIT © 2026 Himanshu — MediQueue

---

<div align="center">

**Built with ❤️ to solve a real problem — patients shouldn't waste hours standing in hospital queues.**

[⭐ Star this repo](https://github.com/Himanshu687-source/Mediqueue) if you found it useful!

</div>
