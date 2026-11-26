# ShikshaSetu AI — Attendance Management System for Rural Schools

An offline-capable, AI-assisted Progressive Web Application (PWA) designed for rural schools with intermittent or absent internet connectivity. Built using Next.js (App Router), React, TypeScript, Tailwind CSS, Recharts, and MongoDB Atlas.

---

## Key Features

1. **AI-Assisted Student Identification**:
   - Live browser camera capture with front/rear camera toggle and viewfinder grid.
   - File upload fallback for existing classroom photographs.
   - Modular AI recognition engine (`lib/recognition-service.ts`) providing facial detection bounding boxes and confidence scores against enrolled student rosters.
   - Privacy-first human-in-the-loop workflow: Every identification requires manual teacher verification before finalizing.
   - Separate storage for recognition results, confidence metrics, and confirmed attendance records.

2. **Offline-First PWA & Auto-Sync**:
   - Service Worker (`sw.js`) caching the application shell and assets.
   - IndexedDB local storage (`lib/offline-db.ts`) caching students, classes, and pending attendance sessions.
   - Live connectivity indicator with an "Unsynced Records" counter badge.
   - Automatic background synchronization when internet connectivity returns.
   - Idempotent sync API (`/api/attendance/sync`) preventing duplicate attendance records.

3. **Role-Based Access Control**:
   - **Admin**: School-wide dashboard KPIs, manage teachers, manage classes, manage students, bulk CSV imports, comprehensive analytics, and audit logs.
   - **Teacher**: Access assigned classes, take AI attendance, view student registers, and record daily attendance.

4. **Student & Teacher Management**:
   - Student demographic tracking: Roll Number, Name, Father's Name, Class, Section, Age, Gender, Contact, Address, and Profile Photo.
   - CSV roster import with error reporting and downloadable template.
   - CSV roster export.
   - Teacher profile management with assigned class grades and qualification records.

5. **Analytics & Reports (Recharts)**:
   - 7-day weekly attendance trend area charts.
   - Class-wise performance comparison bar charts.
   - Daily, weekly, and monthly attendance reports with date range and class filters.
   - Low attendance (< 75%) intervention alerts with parent contact links.
   - Print-ready report styling and CSV downloads.

---

## Technology Stack

- **Framework**: Next.js 16 (App Router) with Webpack
- **Language**: TypeScript 5
- **Styling**: Tailwind CSS
- **Icons**: Lucide React
- **Data Visualization**: Recharts
- **Database**: MongoDB Atlas with Mongoose ODM
- **Local Storage**: IndexedDB (via `idb`)
- **PWA**: Service Workers & Web App Manifest
- **Authentication**: JWT Sessions & HTTP-Only Secure Cookies
- **Password Security**: bcryptjs

---

## Project Structure

```
ai-attendance-system/
├── app/
│   ├── api/
│   │   ├── attendance/
│   │   │   ├── recognition/route.ts # Modular AI recognition endpoint
│   │   │   ├── sync/route.ts        # Idempotent offline sync endpoint
│   │   │   └── route.ts             # Query and save attendance sessions
│   │   ├── auth/
│   │   │   ├── login/route.ts       # Authentication & JWT issuance
│   │   │   ├── logout/route.ts      # Clear auth cookies
│   │   │   └── me/route.ts          # Current authenticated user profile
│   │   ├── classes/
│   │   │   ├── [id]/route.ts        # Single class CRUD
│   │   │   └── route.ts             # List classes with student counts
│   │   ├── dashboard/
│   │   │   └── stats/route.ts       # Live MongoDB KPIs & trend data
│   │   ├── reports/route.ts         # Attendance aggregation & analytics
│   │   ├── seed/route.ts            # Seed realistic rural school dataset
│   │   ├── students/
│   │   │   ├── [id]/route.ts        # Student details & attendance log
│   │   │   ├── import/route.ts      # Bulk CSV roster import
│   │   │   └── route.ts             # Student search & filter list
│   │   └── teachers/
│   │       ├── [id]/route.ts        # Teacher profile update & delete
│   │       └── route.ts             # List and create teachers
│   ├── attendance/
│   │   ├── history/page.tsx         # Attendance session logbook
│   │   ├── take/page.tsx            # Camera + AI detection + review
│   │   └── page.tsx                 # Daily class register
│   ├── classes/page.tsx             # Class and section management
│   ├── dashboard/page.tsx           # Admin and teacher KPI dashboard
│   ├── login/page.tsx               # Sign in with role demo buttons
│   ├── profile/page.tsx             # Staff user profile view
│   ├── reports/page.tsx             # Reports and analytics suite
│   ├── settings/page.tsx            # IndexedDB queue inspector & seed
│   ├── students/
│   │   ├── [id]/page.tsx            # Student profile & history
│   │   ├── add/page.tsx             # Dedicated enrollment form
│   │   └── page.tsx                 # Student table with search/filters
│   ├── globals.css                  # Global styles & design tokens
│   ├── layout.tsx                   # Root PWA shell with SW registration
│   └── page.tsx                     # Entrypoint redirection
├── components/
│   ├── attendance/
│   │   ├── CameraCapture.tsx        # Camera API & canvas snapshot
│   │   ├── FaceRecognitionOverlay.tsx # Bounding boxes overlay
│   │   └── StudentReviewList.tsx    # Verification roster & status pills
│   ├── classes/
│   │   └── ClassFormModal.tsx       # Create/edit class modal
│   ├── dashboard/
│   │   ├── AttendanceCharts.tsx     # Recharts area & bar charts
│   │   ├── RecentActivity.tsx       # Sessions feed & low attendance
│   │   └── StatCard.tsx             # Metric KPI cards
│   ├── layout/
│   │   ├── AppLayout.tsx            # Main shell with responsive sidebar
│   │   ├── Header.tsx               # Online status & sync badge
│   │   └── Sidebar.tsx              # Modern SaaS navigation
│   ├── students/
│   │   ├── CsvImportModal.tsx       # Bulk CSV roster uploader
│   │   └── StudentForm.tsx          # Add/edit student modal
│   ├── teachers/
│   │   └── TeacherFormModal.tsx     # Add/edit teacher modal
│   └── ui/
│       ├── ConfirmDialog.tsx        # Destruction confirmation dialog
│       ├── EmptyState.tsx           # Empty state component
│       ├── LoadingSkeleton.tsx      # Skeleton loaders
│       └── Modal.tsx                # Accessible backdrop dialog
├── lib/
│   ├── auth.ts                      # JWT helpers & authorization guards
│   ├── mongodb.ts                   # Mongoose connection pooling
│   ├── offline-db.ts                # IndexedDB stores & queue methods
│   ├── recognition-service.ts       # Modular AI recognition engine
│   ├── sync-service.ts              # Bi-directional sync manager
│   └── utils.ts                     # CSV parser, formatting, helpers
├── models/
│   ├── AttendanceRecord.ts          # Individual student attendance
│   ├── AttendanceSession.ts         # Classroom session metadata
│   ├── Class.ts                     # School class & section
│   ├── RecognitionResult.ts         # AI recognition bounding boxes
│   ├── Student.ts                   # Student profile & reference data
│   ├── SyncLog.ts                   # Sync logs & conflict tracking
│   ├── Teacher.ts                   # Teacher profiles & assignments
│   └── User.ts                      # Authentication & roles
├── public/
│   ├── icon.svg                     # PWA scalable vector icon
│   ├── manifest.json                # Web App Manifest
│   └── sw.js                        # Service Worker caching logic
├── scripts/
│   └── seed.mjs                     # Standalone database seed script
├── .env.example
├── .env.local
├── package.json
└── tsconfig.json
```

---

## Installation & Setup Instructions

### 1. Prerequisites
- Node.js (v18.0.0 or higher)
- MongoDB instance (MongoDB Atlas cluster or local MongoDB on `127.0.0.1:27017`)

### 2. Environment Configuration
Create or edit `.env.local` in the project root:

```env
# MongoDB Connection String (Atlas URI or local instance)
MONGODB_URI=mongodb://127.0.0.1:27017/ai-attendance-system

# Authentication
NEXTAUTH_SECRET=ai-attendance-system-secret-key-rural-schools-2026
NEXTAUTH_URL=http://localhost:3000
JWT_SECRET=ai-attendance-system-secret-key-rural-schools-2026

# Modular AI Recognition Engine API (optional - defaults to LocalVisionHybridEngine)
AI_RECOGNITION_API_URL=
AI_RECOGNITION_API_KEY=

# Public App Metadata
NEXT_PUBLIC_APP_NAME="ShikshaSetu AI"
NEXT_PUBLIC_APP_VERSION="1.0.0"
NEXT_PUBLIC_SCHOOL_DEFAULT="Rajkiya Madhyamik Vidyalaya, Rampur"
```

### 3. Install Dependencies
```bash
npm install
```

### 4. Seed the Database
Pre-populate the database with demo admin, teachers, classes, 24 students, and 14 days of realistic attendance history:
```bash
node scripts/seed.mjs
```

### 5. Run the Development Server
```bash
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your web browser.

---

## Default Demo Credentials

| Role | Email | Password | Access |
|---|---|---|---|
| **Administrator** | `admin@school.edu` | `admin123` | Full access to school overview, teachers, students, classes, and analytics |
| **Teacher** | `teacher@school.edu` | `teacher123` | Assigned to Class 5A & 5B, AI camera attendance, class register |

*(1-click demo login buttons are also provided directly on the login screen.)*

---

## Testing Offline Functionality

1. Open the application in Chrome, Edge, or any modern browser.
2. Log in using `teacher@school.edu` / `teacher123`.
3. Open Developer Tools (`F12`) -> Go to the **Network** tab -> Set throttling to **Offline** (or disconnect your Wi-Fi).
4. Notice the header indicator switches to **"Offline Mode"**.
5. Navigate to **Take Attendance** (`/attendance/take`):
   - Previously synced student lists remain accessible via IndexedDB.
   - Take attendance manually or upload a classroom photo.
   - Verify student statuses (Present / Absent / Late).
   - Check the verification confirmation box and click **"Save Attendance Locally"**.
6. Notice the confirmation toast indicating the record is safely stored in **IndexedDB**.
7. The header displays an **"Unsynced Records (1)"** pill badge.
8. Re-enable network connectivity in Developer Tools (switch back to **No throttling** / **Online**).
9. The application detects the connection return and automatically triggers `synchronizePendingAttendance()`.
10. The record synchronizes to MongoDB Atlas and clears the pending queue.
