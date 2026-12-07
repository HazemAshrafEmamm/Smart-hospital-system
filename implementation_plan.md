# Smart Hospital System — MVP Implementation Plan

## 1. Executive Summary

Build a **fully functional Smart Hospital System** demo in **5 days** using ASP.NET Core Web API (Modular Monolith), React + TypeScript (Vite), SQL Server (Docker), SignalR, and mock IoT scripts. The system has **5 user interfaces** and **5 roles**, integrating smart parking, ambulance telemetry, room controls, PPE detection, and emergency alerts.

---

## 2. Agreed Decisions Summary

| Decision | Choice |
|---|---|
| OS | macOS |
| Backend | ASP.NET Core 10 Web API + Modular Monolith |
| Database | SQL Server on Docker |
| ORM | Entity Framework Core |
| Auth | Simple JWT (no refresh tokens) |
| Real-time | SignalR |
| Frontend | React + TypeScript + Vite |
| CSS | TailwindCSS v3 |
| Routing | React Router v6 |
| State/API | Axios + React Context (auth) |
| Charts | Chart.js (react-chartjs-2) |
| Design | Light Mode, Navy sidebar, medical aesthetic |
| Hardware | All mocked via Python/Postman scripts |
| Parking | Already built (Python) — API integration only |
| PPE | Software gatekeeper only (no physical relay) |
| ECG | Simulated wave based on BPM value |
| Networking | Bind to `0.0.0.0`, CORS open, use local IP |
| Repo | Monorepo: `backend/`, `frontend/`, `iot-scripts/` |
| Timeline | **5 days** |

---

## 3. Recommended Architecture

```mermaid
graph TB
    subgraph "Frontend (React + Vite)"
        LP["Login Page"]
        AD["Admin Dashboard"]
        MD["Medical Dashboard"]
        PH["Pharmacy Dashboard"]
        PT["Patient Tablet"]
        PP["Patient Portal"]
    end

    subgraph "Backend (ASP.NET Core)"
        API["REST API Controllers"]
        HUB["SignalR Hubs"]
        SVC["Application Services"]
        DOM["Domain Models"]
        INF["Infrastructure / EF Core"]
    end

    subgraph "Database"
        SQL["SQL Server (Docker)"]
    end

    subgraph "IoT / Edge (Mocked)"
        ESP_AMB["ESP32 Ambulance Mock"]
        ESP_ROOM["ESP32 Room Mock"]
        PY_PARK["Python Parking Script"]
        PY_PPE["Python PPE Mock"]
        ESP_FIRE["ESP32 Fire Alarm Mock"]
        ESP_FP["ESP32 Fingerprint Mock"]
    end

    LP --> API
    AD --> API
    AD --> HUB
    MD --> API
    MD --> HUB
    PH --> API
    PT --> API
    PP --> API

    API --> SVC --> DOM
    SVC --> INF --> SQL
    HUB --> SVC

    ESP_AMB -->|"POST /api/iot/ambulance/vitals"| API
    ESP_ROOM -->|"POST /api/iot/room/status"| API
    PY_PARK -->|"POST /api/iot/parking/update"| API
    PY_PPE -->|"POST /api/iot/ppe/detection"| API
    ESP_FIRE -->|"POST /api/iot/fire/alert"| API
    ESP_FP -->|"POST /api/iot/attendance/log"| API
```

---

## 4. Project Folder Structure

```
final_project/
├── backend/
│   └── SmartHospital/
│       ├── SmartHospital.sln
│       └── src/
│           └── SmartHospital.Api/
│               ├── Program.cs
│               ├── appsettings.json
│               ├── appsettings.Development.json
│               ├── Controllers/
│               │   ├── AuthController.cs
│               │   ├── PatientsController.cs
│               │   ├── DoctorsController.cs
│               │   ├── AppointmentsController.cs
│               │   ├── PrescriptionsController.cs
│               │   ├── AdminController.cs
│               │   └── IoT/
│               │       ├── AmbulanceController.cs
│               │       ├── RoomController.cs
│               │       ├── ParkingController.cs
│               │       ├── PpeController.cs
│               │       ├── FireAlarmController.cs
│               │       └── AttendanceController.cs
│               ├── Hubs/
│               │   ├── AmbulanceHub.cs
│               │   ├── AlertHub.cs
│               │   ├── ParkingHub.cs
│               │   └── NurseCallHub.cs
│               ├── Models/
│               │   ├── Domain/
│               │   │   ├── User.cs
│               │   │   ├── Patient.cs
│               │   │   ├── Doctor.cs
│               │   │   ├── Appointment.cs
│               │   │   ├── Prescription.cs
│               │   │   ├── VitalLog.cs
│               │   │   ├── AttendanceLog.cs
│               │   │   ├── ParkingSlot.cs
│               │   │   ├── PpeLog.cs
│               │   │   └── Room.cs
│               │   └── DTOs/
│               │       ├── Auth/
│               │       ├── Patients/
│               │       ├── Appointments/
│               │       ├── Prescriptions/
│               │       └── IoT/
│               ├── Services/
│               │   ├── IAuthService.cs / AuthService.cs
│               │   ├── IPatientService.cs / PatientService.cs
│               │   ├── IAppointmentService.cs / AppointmentService.cs
│               │   ├── IPrescriptionService.cs / PrescriptionService.cs
│               │   └── IIoTService.cs / IoTService.cs
│               ├── Data/
│               │   ├── AppDbContext.cs
│               │   ├── Configurations/
│               │   └── Migrations/
│               ├── Middleware/
│               │   └── ExceptionMiddleware.cs
│               └── Helpers/
│                   ├── JwtHelper.cs
│                   └── MeetingLinkGenerator.cs
├── frontend/
│   ├── package.json
│   ├── vite.config.ts
│   ├── tailwind.config.js
│   ├── tsconfig.json
│   ├── index.html
│   └── src/
│       ├── main.tsx
│       ├── App.tsx
│       ├── index.css
│       ├── api/
│       │   └── axiosInstance.ts
│       ├── context/
│       │   └── AuthContext.tsx
│       ├── hooks/
│       │   ├── useSignalR.ts
│       │   └── useAuth.ts
│       ├── components/
│       │   ├── layout/
│       │   │   ├── Sidebar.tsx
│       │   │   ├── TopBar.tsx
│       │   │   └── DashboardLayout.tsx
│       │   ├── common/
│       │   │   ├── StatCard.tsx
│       │   │   ├── DataTable.tsx
│       │   │   ├── Modal.tsx
│       │   │   ├── StatusBadge.tsx
│       │   │   └── LoadingSpinner.tsx
│       │   ├── charts/
│       │   │   ├── EcgWave.tsx
│       │   │   └── VitalsGauge.tsx
│       │   └── forms/
│       │       ├── LoginForm.tsx
│       │       ├── RegisterForm.tsx
│       │       ├── AppointmentForm.tsx
│       │       └── PrescriptionForm.tsx
│       ├── pages/
│       │   ├── LoginPage.tsx
│       │   ├── RegisterPage.tsx
│       │   ├── admin/
│       │   │   ├── AdminDashboard.tsx
│       │   │   ├── UserManagement.tsx
│       │   │   ├── ParkingMonitor.tsx
│       │   │   └── AttendanceLog.tsx
│       │   ├── medical/
│       │   │   ├── MedicalDashboard.tsx
│       │   │   ├── OutpatientSection.tsx
│       │   │   ├── InpatientSection.tsx
│       │   │   ├── AmbulanceMonitor.tsx
│       │   │   └── PrescriptionCreate.tsx
│       │   ├── pharmacy/
│       │   │   └── PharmacyDashboard.tsx
│       │   ├── patient/
│       │   │   ├── PatientPortal.tsx
│       │   │   ├── BookAppointment.tsx
│       │   │   └── MyRecords.tsx
│       │   └── tablet/
│       │       └── SmartRoomTablet.tsx
│       ├── routes/
│       │   ├── AppRouter.tsx
│       │   └── ProtectedRoute.tsx
│       └── types/
│           └── index.ts
└── iot-scripts/
    ├── README.md
    ├── mock_ambulance.py
    ├── mock_room.py
    ├── mock_parking.py
    ├── mock_ppe.py
    ├── mock_fire_alarm.py
    └── mock_fingerprint.py
```

---

## 5. Database Schema (Diet Plan)

```mermaid
erDiagram
    Users {
        int Id PK
        string FullName
        string Email UK
        string PasswordHash
        string Role
        datetime CreatedAt
        bool IsActive
    }

    Patients {
        int Id PK
        int UserId FK
        string NationalId UK
        datetime DateOfBirth
        string Gender
        string BloodType
        string Phone
        string Address
        int AssignedRoomId FK "nullable"
    }

    Doctors {
        int Id PK
        int UserId FK
        string Specialization
        string LicenseNumber
    }

    Appointments {
        int Id PK
        int PatientId FK
        int DoctorId FK
        datetime ScheduledAt
        string Type "Outpatient|Inpatient"
        string Status "Scheduled|InProgress|Completed|Cancelled"
        string MeetingLink "nullable"
        string Notes "nullable"
    }

    Prescriptions {
        int Id PK
        int AppointmentId FK
        int DoctorId FK
        int PatientId FK
        string Medications "JSON text"
        string Status "Pending|Dispensed"
        datetime CreatedAt
        datetime DispensedAt "nullable"
    }

    Rooms {
        int Id PK
        string RoomNumber
        string Ward
        bool LightOn
        bool NurseCallActive
    }

    VitalLogs {
        int Id PK
        int PatientId FK "nullable"
        string AmbulanceId
        float BPM
        float SpO2
        float Temperature
        datetime RecordedAt
    }

    AttendanceLogs {
        int Id PK
        int UserId FK
        string Method "Fingerprint"
        datetime CheckIn
        datetime CheckOut "nullable"
    }

    ParkingSlots {
        int Id PK
        string SlotNumber
        bool IsOccupied
        datetime LastUpdated
    }

    PpeLogs {
        int Id PK
        bool MaskDetected
        string AccessDecision "Granted|Denied"
        string CameraLocation
        datetime DetectedAt
    }

    Users ||--o| Patients : "has"
    Users ||--o| Doctors : "has"
    Users ||--o{ AttendanceLogs : "logs"
    Patients ||--o{ Appointments : "books"
    Doctors ||--o{ Appointments : "handles"
    Appointments ||--o| Prescriptions : "generates"
    Patients ||--o{ VitalLogs : "has"
    Patients }o--o| Rooms : "assigned to"
```

> [!IMPORTANT]
> **Seeded Data**: Admin, Doctor, Pharmacist, and Nurse accounts will be pre-seeded via `HasData()` in EF Core migrations. A few sample patients, rooms, and parking slots will also be seeded.

---

## 6. REST API Plan

### Auth
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/auth/register` | Patient self-registration | Public |
| POST | `/api/auth/login` | Login (returns JWT) | Public |
| GET | `/api/auth/me` | Get current user profile | Any |

### Admin
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/admin/users` | Create staff account | Admin |
| GET | `/api/admin/users` | List all users | Admin |
| PUT | `/api/admin/users/{id}` | Update user | Admin |
| DELETE | `/api/admin/users/{id}` | Deactivate user | Admin |
| GET | `/api/admin/attendance` | Get attendance logs | Admin |

### Patients
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| GET | `/api/patients` | List patients | Doctor, Nurse, Admin |
| GET | `/api/patients/{id}` | Get patient details | Doctor, Nurse, Admin, Self |
| PUT | `/api/patients/{id}` | Update patient profile | Admin, Self |

### Appointments
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/appointments` | Book appointment | Patient, Admin |
| GET | `/api/appointments` | List appointments (filtered by role) | Any |
| GET | `/api/appointments/{id}` | Get appointment details | Any |
| PUT | `/api/appointments/{id}/status` | Update status | Doctor, Admin |

### Prescriptions
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/prescriptions` | Create prescription | Doctor |
| GET | `/api/prescriptions` | List prescriptions (filtered) | Doctor, Pharmacist, Patient |
| PUT | `/api/prescriptions/{id}/dispense` | Mark as dispensed | Pharmacist |

### IoT Endpoints (Receive data from devices/scripts)
| Method | Endpoint | Description | Auth |
|--------|----------|-------------|------|
| POST | `/api/iot/ambulance/vitals` | Receive ambulance vital signs | API Key |
| POST | `/api/iot/room/{roomId}/lights` | Toggle room lights | Patient, Nurse |
| POST | `/api/iot/room/{roomId}/nurse-call` | Trigger nurse call | Patient |
| POST | `/api/iot/parking/update` | Update parking slot states | API Key |
| GET | `/api/iot/parking/status` | Get all parking slots | Admin |
| POST | `/api/iot/ppe/detection` | Receive PPE detection result | API Key |
| GET | `/api/iot/ppe/logs` | Get PPE access logs | Admin |
| POST | `/api/iot/fire/alert` | Trigger fire alarm | API Key |
| POST | `/api/iot/attendance/log` | Log fingerprint attendance | API Key |

> [!NOTE]
> **IoT API Key**: A simple static API key in `appsettings.json` for IoT endpoints. No OAuth needed — just `X-Api-Key` header validation via a simple middleware.

---

## 7. SignalR Hubs

| Hub | Route | Events | Purpose |
|-----|-------|--------|---------|
| `AmbulanceHub` | `/hubs/ambulance` | `ReceiveVitals(ambulanceId, bpm, spo2, temp)` | Real-time vitals on Medical Dashboard |
| `AlertHub` | `/hubs/alerts` | `FireAlert(location, severity)`, `PpeAlert(decision, location)` | Emergency notifications |
| `ParkingHub` | `/hubs/parking` | `ParkingUpdate(slots[])` | Real-time parking status on Admin Dashboard |
| `NurseCallHub` | `/hubs/nurse-call` | `NurseCallTriggered(roomId, patientName)` | Nurse call on Medical Dashboard |

---

## 8. Frontend — 5 Interfaces

### 8.1 Login/Register Pages
- Unified login → JWT decoded → redirect by role
- Patient self-registration with minimal fields

### 8.2 Admin/Reception Dashboard
- **User Management**: CRUD for staff accounts (table + modal form)
- **Parking Monitor**: 5 slots grid, color-coded (green=vacant, red=occupied), real-time via SignalR
- **Attendance Log**: Table of today's check-ins/check-outs
- **PPE Access Log**: Table of recent mask detection events
- **Stats Cards**: Total patients, today's appointments, staff on duty

### 8.3 Medical Dashboard (Doctors & Nurses)
- **Outpatient Section**: Appointment list, patient details, create prescriptions (Doctors only), meeting links
- **Inpatient Section**: Ward patients list, room status, vital logs
- **Ambulance Monitor**: ECG wave animation (Chart.js streaming), BPM/SpO2/Temp gauges, real-time via SignalR
- **Nurse Calls**: Notification panel for incoming nurse calls (SignalR)
- **Fire/Emergency Alerts**: Full-screen red alert overlay when fire alarm triggers

### 8.4 Pharmacy Dashboard
- Simple table: Pending prescriptions → click "Dispense" → status changes to Dispensed
- Filter by status (Pending/Dispensed)

### 8.5 Patient Smart Room Tablet
- Big toggle buttons: Lights ON/OFF
- Nurse Call button (large, prominent)
- Current room info display
- Minimal, touch-friendly design

### 8.6 Patient Web Portal
- Book appointments (select doctor, date/time)
- View my appointments list
- View my prescriptions
- View my profile

---

## 9. Design System

```
Colors:
  Sidebar/Nav:     #0a1128 (Dark Navy)
  Background:      #f8fafc (Light Gray, bg-gray-50)
  Cards:           #ffffff (White) + shadow-sm + rounded-xl
  Primary:         #4f46e5 (Indigo-600)
  Primary Hover:   #4338ca (Indigo-700)
  Success:         #059669 (Emerald-600) — Stable, Active, Granted
  Danger:          #dc2626 (Red-600) — Critical, Alerts, Denied
  Warning:         #d97706 (Amber-600) — Pending
  Text Primary:    #1e293b (Slate-800)
  Text Secondary:  #64748b (Slate-500)
  Border:          #e2e8f0 (Slate-200)

Typography:
  Font: Inter (Google Fonts)
  
Spacing:
  Card padding: p-6
  Section gaps: space-y-6
  Sidebar width: w-64
```

---

## 10. Authentication Flow

```mermaid
sequenceDiagram
    participant U as User
    participant R as React App
    participant A as API
    participant DB as Database

    U->>R: Enter email + password
    R->>A: POST /api/auth/login
    A->>DB: Validate credentials
    DB-->>A: User record
    A-->>R: JWT token (contains role)
    R->>R: Store JWT in localStorage
    R->>R: Decode JWT → extract role
    R->>R: Redirect to role dashboard
    Note over R: Admin → /admin<br/>Doctor/Nurse → /medical<br/>Pharmacist → /pharmacy<br/>Patient → /patient
```

---

## 11. Hardware Mocking Strategy

Each mock script is a standalone Python file that sends HTTP requests to the API at configurable intervals:

| Script | What it mocks | Frequency | Payload Example |
|--------|---------------|-----------|-----------------|
| `mock_ambulance.py` | ESP32 vitals sensor | Every 2s | `{"ambulanceId": "AMB-01", "bpm": 78, "spo2": 97.5, "temperature": 36.8}` |
| `mock_room.py` | ESP32 room relay feedback | On-demand | `{"roomId": 1, "lightOn": true}` |
| `mock_parking.py` | Python OpenCV parking | Every 10s | `{"slots": [{"id": 1, "occupied": true}, ...]}` |
| `mock_ppe.py` | Python mask detection | Every 5s | `{"maskDetected": true, "accessDecision": "Granted", "cameraLocation": "Main Entrance"}` |
| `mock_fire_alarm.py` | ESP32 MQ-2 gas sensor | Manual trigger | `{"location": "Floor 2 - Ward B", "severity": "High"}` |
| `mock_fingerprint.py` | ESP32 AS608 sensor | Manual trigger | `{"userId": 2, "method": "Fingerprint"}` |

> [!TIP]
> All scripts use the `requests` library and target `http://{LOCAL_IP}:5000/api/iot/...` with the API key header.

---

## 12. Five-Day Implementation Plan

### Day 1: Foundation
- [ ] Set up SQL Server Docker container
- [ ] Create ASP.NET Core solution + project structure
- [ ] Configure EF Core + `AppDbContext` with all entity models
- [ ] Create & run initial migration
- [ ] Seed data (Admin, Doctor, Pharmacist, Nurse, sample patients, rooms, parking slots)
- [ ] Implement JWT auth (login + register + middleware)
- [ ] Create & test `AuthController` (login, register, me)
- [ ] Scaffold React app (Vite + TS + TailwindCSS v3)
- [ ] Set up React Router, AuthContext, Axios instance
- [ ] Build Login page + Register page

### Day 2: Core CRUD + Layout
- [ ] Build DashboardLayout (Sidebar + TopBar) with role-based nav
- [ ] Implement `ProtectedRoute` component
- [ ] Backend: Patients CRUD endpoints + service
- [ ] Backend: Appointments CRUD endpoints + service
- [ ] Backend: Prescriptions CRUD endpoints + service
- [ ] Backend: Admin user management endpoints
- [ ] Frontend: Admin Dashboard shell + User Management page
- [ ] Frontend: Patient Portal shell + Book Appointment page

### Day 3: Medical Dashboard + SignalR
- [ ] Backend: Set up all 4 SignalR hubs
- [ ] Backend: IoT controller endpoints (ambulance, room, parking, ppe, fire, attendance)
- [ ] Frontend: Medical Dashboard with Outpatient/Inpatient sections
- [ ] Frontend: Ambulance Monitor with ECG wave animation (Chart.js streaming line)
- [ ] Frontend: Vitals gauges (BPM, SpO2, Temp cards)
- [ ] Frontend: `useSignalR` hook for all hubs
- [ ] Frontend: Nurse call notification panel
- [ ] Frontend: Fire alert overlay

### Day 4: Remaining Dashboards + IoT Scripts
- [ ] Frontend: Pharmacy Dashboard (prescription list + dispense)
- [ ] Frontend: Patient Smart Room Tablet (lights + nurse call)
- [ ] Frontend: Admin Parking Monitor (5-slot grid)
- [ ] Frontend: Admin Attendance Log page
- [ ] Frontend: Admin PPE Access Log page
- [ ] Frontend: Patient — My Records & My Appointments pages
- [ ] Write all 6 Python mock scripts
- [ ] Test full flow: mock script → API → SignalR → Frontend

### Day 5: Polish, Test, Demo Prep
- [ ] End-to-end testing of all flows
- [ ] Fix bugs and edge cases
- [ ] UI polish (animations, hover effects, loading states, empty states)
- [ ] Add stat cards to each dashboard
- [ ] Configure networking (0.0.0.0 binding, CORS)
- [ ] Test from another device on the same network
- [ ] Write README with setup instructions
- [ ] Prepare demo walkthrough script

---

## 13. Technical Risks

| Risk | Impact | Mitigation |
|------|--------|------------|
| SQL Server on macOS Docker (ARM) | May need Azure SQL Edge image for Apple Silicon | Use `mcr.microsoft.com/azure-sql-edge` image |
| SignalR connection drops | Dashboard shows stale data | Auto-reconnect with exponential backoff in `useSignalR` hook |
| CORS issues between React dev server and API | Frontend can't reach API | Configure permissive CORS in `Program.cs` |
| EF Core migration conflicts | Build errors | Keep migrations simple, avoid complex relationships |
| Chart.js streaming performance | ECG wave lag | Limit data points to last 100, use `requestAnimationFrame` |
| Time pressure (5 days) | Incomplete features | Strict prioritization: Auth → CRUD → SignalR → UI polish |

---

## 14. Verification Plan

### Automated
- `dotnet build` — Backend compiles without errors
- `dotnet ef database update` — Migrations run successfully
- `npm run build` — Frontend builds without errors

### Manual
- Login as each role → verify correct dashboard redirect
- Create appointment → verify it appears in doctor's list
- Create prescription → verify it appears in pharmacy
- Run `mock_ambulance.py` → verify ECG wave updates in real-time
- Toggle room lights from Tablet → verify API response
- Run `mock_parking.py` → verify parking grid updates
- Run `mock_ppe.py` → verify PPE log appears
- Run `mock_fire_alarm.py` → verify red alert overlay
- Access from another device via local IP → verify connectivity

---

## Open Questions

> [!IMPORTANT]
> **Mac chip**: Are you on Apple Silicon (M1/M2/M3) or Intel Mac? This affects the Docker image for SQL Server. If Apple Silicon, we'll use `azure-sql-edge` instead of the standard `mssql-server` image.

> [!IMPORTANT]
> **Parking script integration**: You mentioned the parking Python script is already built. When we get to integration, will you provide the script or should I build the mock from scratch? For now I'll build a mock that matches the expected API contract.

---

PLANNING COMPLETE — WAITING FOR HUMAN APPROVAL
