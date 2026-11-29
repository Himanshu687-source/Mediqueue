# Database Design Specification
## MediQueue — PostgreSQL + Prisma ORM

---

## 1. Overview
The MediQueue database is modeled in PostgreSQL and accessed via Prisma ORM. It enforces relational integrity across hospitals, departments, medical staff, patients, appointments, and audit trails.

---

## 2. Entity Relationship Diagram (ERD)

```mermaid
erDiagram
    HOSPITAL ||--o{ DEPARTMENT : "has"
    HOSPITAL ||--o{ DOCTOR : "employs"
    HOSPITAL ||--o{ USER : "authorizes"
    HOSPITAL ||--o{ APPOINTMENT : "hosts"

    DEPARTMENT ||--o{ DOCTOR : "groups"

    DOCTOR ||--o| USER : "linked_to"
    DOCTOR ||--o{ APPOINTMENT : "consults"

    PATIENT ||--o{ APPOINTMENT : "receives"

    APPOINTMENT ||--o{ AUDIT_LOG : "generates"
    USER ||--o{ AUDIT_LOG : "performs"
```

---

## 3. Data Dictionary

### 3.1. `Hospital`
Represents an OPD healthcare facility.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique hospital identifier |
| `name` | String | Not Null | Legal hospital facility name |
| `address` | String | Not Null | Physical location |
| `phone` | String | Not Null | Primary reception contact |
| `createdAt` | Timestamp | Default now() | Creation timestamp |
| `updatedAt` | Timestamp | Auto updated | Last modification timestamp |

### 3.2. `Department`
Specialized clinical divisions within a hospital (e.g., Cardiology, Orthopedics).

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique department identifier |
| `name` | String | Not Null | Department name |
| `hospitalId` | UUID | Foreign Key -> Hospital(id) | Enclosing hospital |
| `createdAt` | Timestamp | Default now() | Creation timestamp |
| `updatedAt` | Timestamp | Auto updated | Last modification timestamp |

### 3.3. `Doctor`
Attending physicians conducting outpatient consultations.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique doctor identifier |
| `name` | String | Not Null | Doctor full title & name |
| `specialization` | String | Not Null | Medical specialty |
| `departmentId` | UUID | Foreign Key -> Department(id) | Assigned department |
| `hospitalId` | UUID | Foreign Key -> Hospital(id) | Assigned hospital |
| `avgConsultationMinutes`| Integer | Default 10 | Baseline consultation duration for ETA calculation |
| `createdAt` | Timestamp | Default now() | Creation timestamp |
| `updatedAt` | Timestamp | Auto updated | Last modification timestamp |

### 3.4. `User`
Authorized system operators (Admin, Receptionist, Doctor).

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique user identifier |
| `email` | String | Unique, Not Null | Login email identifier |
| `passwordHash` | String | Not Null | Bcrypt hashed password |
| `role` | Enum | ADMIN, RECEPTIONIST, DOCTOR | Access control role |
| `doctorId` | UUID | Foreign Key -> Doctor(id), Nullable | Linked doctor entity if role=DOCTOR |
| `hospitalId` | UUID | Foreign Key -> Hospital(id) | Scoped facility |
| `createdAt` | Timestamp | Default now() | Creation timestamp |
| `updatedAt` | Timestamp | Auto updated | Last modification timestamp |

### 3.5. `Patient`
Clinical service recipients.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique patient identifier |
| `name` | String | Not Null | Patient full name |
| `phone` | String | Not Null, Indexed | Contact phone number |
| `age` | Integer | Not Null | Age in years |
| `gender` | String | Not Null | Male, Female, Other |
| `createdAt` | Timestamp | Default now() | Creation timestamp |
| `updatedAt` | Timestamp | Auto updated | Last modification timestamp |

### 3.6. `Appointment`
Token-based consultation record.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique appointment identifier |
| `patientId` | UUID | Foreign Key -> Patient(id) | Queued patient |
| `doctorId` | UUID | Foreign Key -> Doctor(id) | Assigned doctor |
| `hospitalId` | UUID | Foreign Key -> Hospital(id) | Hospital location |
| `tokenNumber` | Integer | Not Null | Monotonically increasing queue number |
| `source` | Enum | ONLINE, OFFLINE | Booking channel |
| `status` | Enum | WAITING, CALLED, IN_CONSULTATION, COMPLETED, SKIPPED, CANCELLED | Consultation lifecycle |
| `appointmentDate` | Date | Not Null, Indexed | Date of consultation (YYYY-MM-DD) |
| `createdAt` | Timestamp | Default now() | Booking creation timestamp |
| `updatedAt` | Timestamp | Auto updated | Status transition timestamp |

### 3.7. `AuditLog`
Immutable compliance and event log for queue actions.

| Column | Type | Constraints | Description |
|---|---|---|---|
| `id` | UUID | Primary Key | Unique audit log ID |
| `appointmentId` | UUID | Foreign Key -> Appointment(id) | Target appointment |
| `action` | String | Not Null | STATUS_CHANGE, TOKEN_GENERATION, CANCEL |
| `performedBy` | String | Nullable | User ID or System identifier |
| `notes` | String | Nullable | Additional context or remarks |
| `createdAt` | Timestamp | Default now() | Action timestamp |

---

## 4. State Transitions

```
[ WAITING ] ──────► [ CALLED ] ──────► [ IN_CONSULTATION ] ──────► [ COMPLETED ]
     │                   │
     │                   ▼
     │              [ SKIPPED ]
     │                   │ (recall)
     │                   ▼
     ├─────────────► [ WAITING ]
     ▼
[ CANCELLED ]
```
