# 🎓 SPVS — Student Portfolio Verification System
### Full-Stack MERN + AI Project

A production-grade portfolio verification platform with MongoDB, Express, React, Node.js, and Claude AI integration.

---

## 🚀 Quick Start (5 steps)

### Prerequisites
- Node.js 18+
- MongoDB (local or Atlas)
- Anthropic API key (for AI features)

---

### Step 1 — Clone / open the project
Open the `spvs/` folder in VS Code.

### Step 2 — Set up environment variables
```bash
cp .env.example .env
```
Edit `.env` and fill in:
```
MONGO_URI=mongodb://localhost:27017/spvs
JWT_SECRET=any_long_random_string_here
ANTHROPIC_API_KEY=sk-ant-your-key-here
```

**Get your Anthropic API key:** https://console.anthropic.com

### Step 3 — Install all dependencies
```bash
npm run install-all
```
This installs both server and client packages.

### Step 4 — Seed the database
```bash
npm run seed
```
Creates 4 demo users and sample data.

### Step 5 — Start the app
```bash
npm run dev
```
- **Frontend:** http://localhost:5173
- **Backend API:** http://localhost:5000

---

## 🔐 Demo Accounts

| Role | Email | Password |
|------|-------|----------|
| Student | arjun@student.edu | demo123 |
| Faculty Verifier | priya@faculty.edu | demo123 |
| Recruiter | riya@techrecruit.com | demo123 |
| Admin | admin@spvs.edu | demo123 |

---

## 🗂️ Project Structure

```
spvs/
├── server/                  # Node.js + Express backend
│   ├── config/
│   │   ├── db.js           # MongoDB connection
│   │   └── seed.js         # Database seeder
│   ├── middleware/
│   │   └── auth.js         # JWT auth + role middleware
│   ├── models/
│   │   ├── User.js
│   │   ├── Project.js
│   │   ├── Certificate.js
│   │   ├── Verification.js
│   │   └── index.js        # Notification, AuditEvent, Appeal
│   ├── routes/
│   │   ├── auth.js         # Register, login, profile
│   │   ├── projects.js     # CRUD + submit
│   │   ├── verifications.js # Queue, decide, start-review
│   │   ├── certificates.js
│   │   ├── notifications.js
│   │   ├── audit.js
│   │   ├── appeals.js
│   │   ├── users.js
│   │   ├── dashboard.js
│   │   └── ai.js           # Claude AI integration
│   └── index.js            # Express server entry
│
├── client/                  # React + Vite frontend
│   └── src/
│       ├── api/index.js    # Axios API client
│       ├── context/        # Auth context
│       ├── components/
│       │   ├── UI.jsx      # Shared components
│       │   └── Layout.jsx  # Sidebar + topbar
│       └── pages/
│           ├── Login.jsx
│           ├── Register.jsx
│           ├── Dashboard.jsx
│           ├── Projects.jsx    # + AI completeness check
│           ├── Certificates.jsx
│           ├── Queue.jsx       # + AI reviewer assist
│           ├── Search.jsx
│           ├── Notifications.jsx
│           ├── Audit.jsx
│           ├── Appeals.jsx
│           ├── Profile.jsx
│           ├── Users.jsx
│           ├── Analytics.jsx
│           └── Reports.jsx
│
├── .env.example
├── package.json
└── README.md
```

---

## 🤖 AI Features (Claude-powered)

All AI calls go through `/api/ai` and hit the Anthropic API server-side.

| Feature | Endpoint | Description |
|---------|----------|-------------|
| Completeness Analysis | `POST /api/ai/analyze-project` | Scores student project 0–100, finds gaps |
| Reviewer Assistant | `POST /api/ai/reviewer-assist` | Helps faculty with suggested score + checklist |
| Description Improver | `POST /api/ai/improve-description` | Rewrites project description professionally |

All AI features have graceful fallbacks if the API is unavailable.

---

## 🔑 Key Features by Role

### Student
- Create/edit/delete projects (draft state)
- Submit projects for verification
- AI completeness check before submitting
- AI-powered description improvement
- Upload certificates with credential details
- View public profile (editable)
- Real-time notifications
- File appeals for rejected verifications

### Faculty Verifier
- View and manage verification queue
- Start review, then approve/reject with notes + score
- AI reviewer assistant (suggested score, red flags, checklist)
- Verify/reject certificates
- Search student portfolios
- View audit log

### Recruiter
- Search all student portfolios by name, tech, status
- View full student profiles with verified projects
- Shortlist candidates
- Export reports as CSV

### Admin
- Full user management (create, suspend, activate)
- All verifications queue
- Audit log (immutable, searchable)
- Platform analytics (charts, trends, top technologies)
- Reports with export

---

## 📡 API Endpoints

```
POST   /api/auth/register
POST   /api/auth/login
GET    /api/auth/me
PATCH  /api/auth/me

GET    /api/projects
POST   /api/projects
GET    /api/projects/:id
PATCH  /api/projects/:id
POST   /api/projects/:id/submit
DELETE /api/projects/:id

GET    /api/verifications
GET    /api/verifications/:id
PATCH  /api/verifications/:id/decide
PATCH  /api/verifications/:id/start-review

GET    /api/certificates
POST   /api/certificates
PATCH  /api/certificates/:id/verify
DELETE /api/certificates/:id

GET    /api/notifications
PATCH  /api/notifications/:id/read
PATCH  /api/notifications/read-all

GET    /api/audit
GET    /api/appeals
POST   /api/appeals
PATCH  /api/appeals/:id/resolve

GET    /api/users
POST   /api/users
PATCH  /api/users/:id/status
GET    /api/users/:id/profile

GET    /api/dashboard
POST   /api/ai/analyze-project
POST   /api/ai/reviewer-assist
POST   /api/ai/improve-description
```

---

## 🛠️ Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, React Router 6, Vite, Axios |
| Backend | Node.js, Express 4, JWT auth |
| Database | MongoDB with Mongoose ODM |
| AI | Anthropic Claude (claude-sonnet-4) |
| Security | bcryptjs, helmet, express-rate-limit |

---

## ⚙️ MongoDB with Atlas (cloud)

If you don't have MongoDB installed locally:
1. Go to https://cloud.mongodb.com — free tier
2. Create a cluster → Connect → Get connection string
3. Replace `MONGO_URI` in `.env` with your Atlas URI

---

## 🐛 Troubleshooting

**MongoDB connection error:**
- Make sure MongoDB is running: `mongod` or use Atlas
- Check MONGO_URI in `.env`

**AI features not working:**
- Check ANTHROPIC_API_KEY in `.env`
- AI has graceful fallback — app still works without it

**Port conflicts:**
- Backend runs on 5000, frontend on 5173
- Change PORT in `.env` if needed

**"Cannot find module" errors:**
- Run `npm run install-all` again
