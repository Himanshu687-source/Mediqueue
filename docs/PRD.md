# Product Requirements Document (PRD)
## MediQueue — Hospital OPD Queue Management SaaS

---

## 1. Executive Summary
MediQueue is an open-source, enterprise-grade Hospital Outpatient Department (OPD) queue management system. It minimizes patient wait times, eliminates physical crowds in waiting areas, provides real-time estimated wait times (ETAs), and synchronizes queue status across doctors, receptionists, TV display screens, and online patients using Socket.IO.

---

## 2. Problem Statement
- **Crowded OPD Waiting Areas**: Patients wait for hours without knowing their exact position in line.
- **Unpredictable Consultation Times**: Lack of visibility into delays causes patient frustration.
- **Disconnected Channels**: Walk-in (offline) patients and online booked patients often conflict for appointment slots.
- **Manual Overhead for Doctors & Receptionists**: Paper tokens, manual shouting of patient names, and lack of real-time audit trails.

---

## 3. Product Vision & Goals
- Provide deterministic, atomic token allocation for both walk-in and online patients.
- Offer live synchronization across all stakeholders through WebSockets (Socket.IO).
- Calculate dynamic Estimated Time of Arrival (ETA) based on active doctor consultation times and queue depth.
- Display high-visibility, audio-alert TV board displays for OPD waiting areas.
- Provide role-specific dashboards with streamlined workflows for Admin, Receptionist, and Doctor.

---

## 4. User Personas & Core Workflows

### 4.1. Admin
- **Goal**: Configure hospital infrastructure, departments, doctors, and staff credentials.
- **Key Actions**:
  - Create and manage hospitals and departments.
  - Onboard doctors with average consultation durations.
  - Provision receptionist and doctor user accounts.
  - Review daily analytics: token throughput, cancellations, no-shows, average wait times.

### 4.2. Receptionist
- **Goal**: Rapidly issue walk-in tokens, manage arrivals, and handle queue exceptions.
- **Key Actions**:
  - Register new walk-in patients or search existing patients by phone number.
  - Issue instantaneous offline tokens with printable slips.
  - Monitor doctor queues in real time.
  - Reschedule or cancel appointments upon patient request.

### 4.3. Doctor
- **Goal**: Frictionless consultation workflow with minimal screen time.
- **Key Actions**:
  - View today's queue categorized by WAITING, CALLED, IN_CONSULTATION, COMPLETED, and SKIPPED.
  - Call next patient (triggers TV audio chime and real-time screen update).
  - Start consultation (tracks actual consultation start time).
  - Complete consultation (moves to next patient in line).
  - Skip no-show patients (allows recall later if patient returns).

### 4.4. Patient (Online Booking / Self-Service)
- **Goal**: Book OPD tokens remotely and track live queue status.
- **Key Actions**:
  - Select hospital, department, and doctor.
  - Fill contact information to receive digital token and live ETA.
  - Track live queue position and estimated arrival time on mobile browser.

### 4.5. Hospital Waiting Area TV Display
- **Goal**: Fullscreen public TV board displaying active token and upcoming queue.
- **Key Actions**:
  - Displays large token number currently being called.
  - Lists next 3-5 waiting tokens.
  - Emits audible gong/chime when a token is called.

---

## 5. System Architecture

```
[ Frontend: React + Vite + Tailwind ]
       │                │
   REST (Axios)    WebSocket (Socket.IO)
       │                │
       ▼                ▼
[ Backend: Node.js + Express.js + Socket.IO Server ]
       │
   Prisma ORM (Transactions)
       │
       ▼
[ PostgreSQL Database ]
```

---

## 6. Functional Specifications

### 6.1. Atomic Token Generation
- All tokens for a specific doctor on a given date must be monotonically increasing integers starting from 1.
- Both online and walk-in bookings pass through `QueueService.generateToken()`.
- Uses database transactions with max token aggregation to prevent race conditions:
  ```js
  const max = await tx.appointment.aggregate({
    where: { doctorId, appointmentDate: date, status: { not: 'CANCELLED' } },
    _max: { tokenNumber: true }
  });
  const tokenNumber = (max._max.tokenNumber ?? 0) + 1;
  ```

### 6.2. Status State Machine
- `WAITING`: Patient registered and queued.
- `CALLED`: Doctor summoned the patient.
- `IN_CONSULTATION`: Patient is inside the consultation room.
- `COMPLETED`: Consultation successfully finished.
- `SKIPPED`: Patient was called but did not appear; can be recalled.
- `CANCELLED`: Appointment voided before consultation.

### 6.3. Real-Time Event Architecture
- `queue:updated`: Emitted whenever appointment status changes (doctor room, reception, patient app update immediately).
- `token:called`: Broadcast to room `queue:hospitalId` and `queue:doctorId` triggering screen flash and chime.

---

## 7. Non-Functional Requirements
- **Performance**: Sub-100ms API response time for token generation and queue status.
- **Reliability**: Zero duplicate tokens issued per doctor per day.
- **Usability**: Accessible on 1080p/4K TV screens, tablets, and smartphones.
- **Security**: Password hashing with bcrypt (cost factor 10), signed JWT authentication, role-based authorization middleware.
