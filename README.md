# 📁 Document Management System (DMS)

> A secure, scalable, three-tier web application for centralized document management with role-based access control, dynamic document categories, approval workflows, and audit logging.

---

## 📌 Table of Contents

1. [Project Overview](#project-overview)
2. [Technology Stack](#technology-stack)
3. [Project Structure](#project-structure)
4. [User Roles & Permissions](#user-roles--permissions)
5. [Document Workflow](#document-workflow)
6. [Database Schema](#database-schema)
7. [API Reference](#api-reference)
8. [Environment Configuration](#environment-configuration)
9. [Development Setup](#development-setup)
10. [Development Roadmap](#development-roadmap)
11. [Security Architecture](#security-architecture)
12. [Scripts Reference](#scripts-reference)

---

## Project Overview

The DMS is a full-stack web application that provides a centralized platform for uploading, managing, reviewing, and approving documents across three hierarchical user roles: **User**, **Admin**, and **Super Admin**.

### Key Capabilities

| Capability | Description |
|---|---|
| 🔐 Role-Based Access | Three-tier access: User → Admin → Super Admin |
| 📄 Dynamic Forms | Category-specific, configurable document forms |
| ✅ Approval Workflow | Draft → Submitted → Pending → Approved / Rejected |
| 🗂️ Version Control | Every resubmission creates a traceable new version |
| 🧑‍💼 Admin Isolation | Admins can only see their assigned users |
| 📊 Reports | Excel and PDF reports per role |
| 🔍 Audit Logs | Every action recorded with actor, timestamp, and IP |
| 🔔 Notifications | In-app notification system for all key events |

---

## Technology Stack

### Frontend
| Package | Version | Purpose |
|---|---|---|
| React | ^19.x | UI library |
| Vite | ^8.x | Build tool & dev server |
| Tailwind CSS | ^4.x | Utility-first styling |
| React Router DOM | ^7.x | Client-side routing |
| Axios | ^1.x | HTTP client with interceptors |
| Lucide React | latest | Icon library |

### Backend
| Package | Version | Purpose |
|---|---|---|
| Node.js | v24.x | Runtime |
| Express.js | ^5.x | HTTP server / REST API |
| Mongoose | ^8.x | MongoDB ODM |
| bcryptjs | ^2.x | Password hashing (12 salt rounds) |
| jsonwebtoken | ^9.x | JWT token generation & verification |
| helmet | ^8.x | Secure HTTP headers |
| express-rate-limit | ^7.x | Request rate limiting |
| cors | ^2.x | Cross-origin resource sharing |
| multer | ^2.x | File upload handling |
| morgan | ^1.x | HTTP request logging |
| nodemon | ^3.x | Dev auto-restart |

### Database
| Service | Details |
|---|---|
| MongoDB Atlas | Cloud-hosted, free M0 tier for development |
| Mongoose ODM | Schema validation, indexes, relationships |

### Reporting
| Package | Purpose |
|---|---|
| ExcelJS | Excel report generation (.xlsx) |
| PDFKit | PDF report generation |

---

## Project Structure

```
d:\AMOGH - D\dms\
│
├── server.js                    ← Express application entry point
├── package.json                 ← Backend dependencies & npm scripts
├── .env                         ← Environment variables (never commit)
├── .gitignore
│
├── src/
│   ├── config/
│   │   └── db.js                ← MongoDB Atlas connection
│   │
│   ├── models/                  ← Mongoose schemas
│   │   ├── User.js
│   │   ├── Document.js
│   │   ├── DocumentVersion.js
│   │   ├── DocumentCategory.js
│   │   ├── AuditLog.js
│   │   └── Notification.js
│   │
│   ├── middleware/
│   │   ├── auth.js              ← authenticate + authorize()
│   │   └── errorHandler.js      ← Global error + 404 handler
│   │
│   ├── controllers/             ← Business logic (one per resource)
│   │   └── authController.js
│   │
│   ├── routes/                  ← Express routers
│   │   └── auth.js
│   │
│   └── utils/
│       ├── auditLogger.js       ← createAuditLog() helper
│       ├── helpers.js           ← JWT, response, pagination
│       └── seedSuperAdmin.js    ← Initial Super Admin seed
│
├── uploads/                     ← Local file storage (dev only)
│
└── frontend/                    ← React + Vite application
    ├── vite.config.js           ← Tailwind plugin + API proxy
    ├── package.json
    ├── .env
    │
    └── src/
        ├── main.jsx             ← React root
        ├── App.jsx              ← Router & route definitions
        ├── index.css            ← Tailwind import + global styles
        │
        ├── api/
        │   ├── axios.js         ← Axios instance + interceptors
        │   └── index.js         ← API function exports
        │
        ├── context/
        │   └── AuthContext.jsx  ← Global auth state & useAuth hook
        │
        ├── components/
        │   ├── common/
        │   │   └── ProtectedRoute.jsx
        │   └── layouts/         ← Sidebar, Header, etc. (Phase 8)
        │
        ├── hooks/               ← Custom hooks (Phase 3+)
        │
        ├── pages/
        │   ├── auth/
        │   │   ├── LoginPage.jsx
        │   │   ├── ForgotPasswordPage.jsx   ← Phase 2
        │   │   └── ResetPasswordPage.jsx    ← Phase 2
        │   │
        │   ├── user/
        │   │   ├── UserDashboard.jsx
        │   │   ├── UploadDocument.jsx       ← Phase 6
        │   │   ├── MyDocuments.jsx          ← Phase 6
        │   │   └── Profile.jsx              ← Phase 2
        │   │
        │   ├── admin/
        │   │   ├── AdminDashboard.jsx
        │   │   ├── AssignedUsers.jsx        ← Phase 4
        │   │   ├── PendingApprovals.jsx     ← Phase 7
        │   │   └── Reports.jsx              ← Phase 9
        │   │
        │   └── superadmin/
        │       ├── SuperAdminDashboard.jsx
        │       ├── AdminManagement.jsx      ← Phase 3
        │       ├── UserManagement.jsx       ← Phase 3
        │       ├── AssignUsers.jsx          ← Phase 4
        │       ├── CategoryManagement.jsx   ← Phase 5
        │       ├── AuditLogs.jsx            ← Phase 9
        │       └── SystemSettings.jsx       ← Phase 10
        │
        └── utils/               ← Frontend helpers
```

---

## User Roles & Permissions

### 👤 User
- Login with credentials created by Super Admin
- Upload documents and select categories
- Fill category-specific dynamic forms
- Track document approval status
- View rejection reasons
- Resubmit rejected documents (creates new version)
- **Cannot** access other users' data
- **Cannot** approve documents

### 🛡️ Admin
- Login with credentials created by Super Admin
- View and manage **assigned users only** (data isolation)
- Upload documents on behalf of assigned users
- Review, approve, or reject user-submitted documents
- Add rejection comments
- View reports for assigned users
- **Cannot** create Admin accounts
- **Cannot** approve documents they uploaded themselves

### 👑 Super Admin
- Full system access
- Create Admin and User accounts
- Assign / reassign users to Admins
- Activate / deactivate any account
- View all users, admins, documents
- Approve or reject Admin-uploaded documents
- Manage document categories and dynamic fields
- View all reports and audit logs
- Manage system settings

---

## Document Workflow

```
                    ┌─────────┐
                    │  DRAFT  │  ← Created but not submitted
                    └────┬────┘
                         │ User submits
                    ┌────▼────────┐
                    │  SUBMITTED  │
                    └────┬────────┘
                         │ System moves to queue
                 ┌───────▼──────────┐
                 │ PENDING APPROVAL │
                 └───┬──────────┬───┘
                     │          │
             ┌───────▼──┐  ┌───▼──────┐
             │ APPROVED │  │ REJECTED │ ← Requires rejection reason
             └──────────┘  └────┬─────┘
                                │ User resubmits
                         ┌──────▼───────┐
                         │ RESUBMITTED  │ ← New DocumentVersion created
                         └──────┬───────┘
                                │
                     ┌──────────▼───────────┐
                     │  PENDING APPROVAL    │ ← Back in queue
                     └──────────────────────┘
```

### Approval Rules
| Uploader | Reviewer |
|---|---|
| User | Assigned Admin |
| Admin (on behalf of user) | Super Admin |
| Super Admin | N/A (auto-approved) |

---

## Database Schema

### `users`
| Field | Type | Description |
|---|---|---|
| `fullName` | String | Required |
| `email` | String | Unique, lowercase |
| `passwordHash` | String | bcrypt, select: false |
| `role` | Enum | `user` \| `admin` \| `superadmin` |
| `adminId` | ObjectId → User | Admin assigned to this user |
| `status` | Enum | `active` \| `inactive` \| `suspended` |
| `createdBy` | ObjectId → User | Who created this account |
| `isDeleted` | Boolean | Soft delete flag |
| `lastLogin` | Date | Last successful login timestamp |

### `documents`
| Field | Type | Description |
|---|---|---|
| `userId` | ObjectId → User | Document owner |
| `uploadedBy` | ObjectId → User | Actual uploader (may be admin) |
| `adminId` | ObjectId → User | Admin assigned at upload time |
| `categoryId` | ObjectId → Category | Document category |
| `categorySchemaVersion` | Number | Schema snapshot version |
| `title` | String | Document title |
| `formData` | Mixed | Dynamic field values |
| `currentVersionId` | ObjectId → Version | Latest version reference |
| `status` | Enum | draft / submitted / pending_approval / approved / rejected / resubmitted |
| `reviewedBy` | ObjectId → User | Approver/rejecter |
| `rejectionReason` | String | Set on rejection |
| `isDeleted` | Boolean | Soft delete flag |

### `documentversions`
| Field | Type | Description |
|---|---|---|
| `documentId` | ObjectId → Document | Parent document |
| `versionNumber` | Number | Increments on each resubmit |
| `fileName` | String | Stored file name |
| `storageKey` | String | Internal path (never exposed) |
| `mimeType` | String | e.g. `application/pdf` |
| `fileSize` | Number | Bytes |
| `uploadedBy` | ObjectId → User | Who uploaded this version |
| `formData` | Mixed | Snapshot of form data at this version |

### `documentcategories`
| Field | Type | Description |
|---|---|---|
| `name` | String | Unique category name |
| `fields` | Array | Dynamic field definitions |
| `allowedFileTypes` | [String] | e.g. `['pdf', 'jpg']` |
| `maxFileSizeMB` | Number | Max upload size |
| `isActive` | Boolean | Enable/disable category |
| `schemaVersion` | Number | Incremented on field changes |

**Field Types:** `text` | `number` | `email` | `phone` | `date` | `dropdown` | `textarea` | `checkbox`

### `auditlogs`
| Field | Type | Description |
|---|---|---|
| `actorId` | ObjectId → User | Who performed the action |
| `actorRole` | Enum | Role at time of action |
| `action` | String | e.g. `USER_LOGIN`, `DOCUMENT_APPROVED` |
| `targetType` | Enum | `user` \| `document` \| `category` \| `auth` |
| `targetId` | ObjectId | The affected record |
| `details` | Mixed | Additional context |
| `ipAddress` | String | Client IP |

### `notifications`
| Field | Type | Description |
|---|---|---|
| `recipientId` | ObjectId → User | Notification target |
| `title` | String | Short title |
| `message` | String | Full message |
| `type` | Enum | Event type |
| `isRead` | Boolean | Read state |
| `relatedId` | ObjectId | Related document/user |

---

## API Reference

### Authentication — `/api/auth`
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `POST` | `/api/auth/login` | Public | Login and get JWT |
| `GET` | `/api/auth/me` | 🔒 Any | Get current user profile |
| `POST` | `/api/auth/logout` | 🔒 Any | Logout (audit logged) |
| `POST` | `/api/auth/forgot-password` | Public | Send reset email *(Phase 2)* |
| `POST` | `/api/auth/reset-password` | Public | Reset with token *(Phase 2)* |

### Users — `/api/users` *(Phase 3)*
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/users` | 🔒 SuperAdmin | List all users |
| `POST` | `/api/users` | 🔒 SuperAdmin | Create user or admin |
| `GET` | `/api/users/:id` | 🔒 Admin+ | Get user by ID |
| `PATCH` | `/api/users/:id` | 🔒 Admin+ | Update user |
| `DELETE` | `/api/users/:id` | 🔒 SuperAdmin | Soft delete user |

### Documents — `/api/documents` *(Phase 6–7)*
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/documents` | 🔒 Any | List documents (role-filtered) |
| `POST` | `/api/documents` | 🔒 Any | Upload new document |
| `GET` | `/api/documents/:id` | 🔒 Owner/Admin | Get document |
| `PATCH` | `/api/documents/:id/submit` | 🔒 Owner | Submit for approval |
| `PATCH` | `/api/documents/:id/approve` | 🔒 Admin/SA | Approve document |
| `PATCH` | `/api/documents/:id/reject` | 🔒 Admin/SA | Reject with reason |
| `GET` | `/api/documents/:id/file` | 🔒 Owner/Admin | Secure file download |

### Categories — `/api/categories` *(Phase 5)*
| Method | Endpoint | Auth | Description |
|---|---|---|---|
| `GET` | `/api/categories` | 🔒 Any | List active categories |
| `POST` | `/api/categories` | 🔒 SuperAdmin | Create category |
| `PATCH` | `/api/categories/:id` | 🔒 SuperAdmin | Update category/fields |
| `DELETE` | `/api/categories/:id` | 🔒 SuperAdmin | Deactivate category |

---

## Environment Configuration

File: `d:\AMOGH - D\dms\.env`

```env
# Server
NODE_ENV=development
PORT=5000

# MongoDB Atlas
MONGO_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/dms?retryWrites=true&w=majority

# JWT
JWT_SECRET=<min 32 random characters>
JWT_EXPIRES_IN=7d

# CORS
FRONTEND_URL=http://localhost:5173

# Super Admin Seed
SUPER_ADMIN_EMAIL=superadmin@dms.com
SUPER_ADMIN_PASSWORD=SuperAdmin@123
SUPER_ADMIN_FULLNAME=Super Administrator

# Uploads
MAX_FILE_SIZE_MB=10
UPLOAD_DIR=uploads

# Rate Limiting
RATE_LIMIT_WINDOW_MS=900000
RATE_LIMIT_MAX=100
```

> **Never commit `.env` to Git.** It is already in `.gitignore`.

---

## Development Setup

### Prerequisites
- Node.js v18+
- npm v9+
- Git
- MongoDB Atlas account (free)
- VS Code

### 1. Clone / Navigate to Project
```powershell
cd "d:\AMOGH - D\dms"
```

### 2. Configure Environment
Edit `.env` and set `MONGO_URI` with your Atlas connection string.

### 3. Seed Super Admin (run once)
```powershell
npm run seed
```

### 4. Start Backend
```powershell
npm run dev
# Runs on http://localhost:5000
```

### 5. Start Frontend
```powershell
cd frontend
npm run dev
# Runs on http://localhost:5173
```

### 6. Open App
```
http://localhost:5173
Login: superadmin@dms.com / SuperAdmin@123
```

---

## Development Roadmap

| Phase | Description | Status |
|---|---|---|
| **Phase 1** | Project setup, environment, folder structure, base models, auth routes, login UI | ✅ Complete |
| **Phase 2** | Forgot/reset password, change password, profile update, auth hardening | ✅ Complete |
| **Phase 3** | User & Admin management (CRUD, list, status toggle) | ✅ Complete |
| **Phase 4** | Admin-wise user assignment, reassignment, workload balancing | ✅ Complete |
| **Phase 5** | Document category builder, dynamic field configuration, schema versioning | ✅ Complete |
| **Phase 6** | Document upload, private disk storage, multi-version audit trail, dynamic form validation | ✅ Complete |
| **Phase 7** | Document review & approval workflow (Admin & Super Admin approval queues, self-approval prevention) | ✅ Complete |
| **Phase 8** | Full dashboards, sidebar layouts, live notifications center | ✅ Complete |
| **Phase 9** | Reports (Excel/PDF), audit log UI | ✅ Complete |
| **Phase 10** | Security hardening, automated E2E testing, system settings & production deployment | ✅ Complete |

---

## Security Architecture

| Layer | Implementation |
|---|---|
| **Passwords** | bcrypt with 12 salt rounds |
| **Authentication** | JWT (7-day expiry, signed with 32+ char secret) |
| **Authorization** | Role-based middleware on every protected route |
| **Data Isolation** | Admin queries always scoped by `adminId` |
| **Rate Limiting** | 100 req/15 min global; 20 req/15 min on login |
| **HTTP Headers** | `helmet` sets CSP, HSTS, X-Frame-Options, etc. |
| **Input Validation** | `express-validator` on all write endpoints |
| **File Validation** | MIME type + file size checked server-side |
| **Audit Logging** | Every action logged with actor, IP, timestamp |
| **Soft Deletion** | Records marked `isDeleted` — never hard deleted |
| **Error Handling** | No stack traces exposed in production |
| **CORS** | Allowlist-only (frontend URL from env) |

---

## Scripts Reference

### Backend (`d:\AMOGH - D\dms\`)
```powershell
npm run dev      # Start with nodemon (hot reload)
npm run start    # Start production server
npm run seed     # Create initial Super Admin account
```

### Frontend (`d:\AMOGH - D\dms\frontend\`)
```powershell
npm run dev      # Vite dev server (port 5173)
npm run build    # Production build → dist/
npm run preview  # Preview production build
```

---

*Generated: November 2026 | DMS v1.0 | All 10 Phases Complete & Verified*

