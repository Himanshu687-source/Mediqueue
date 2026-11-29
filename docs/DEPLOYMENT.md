# MediQueue — Deployment Guide

## Architecture Overview

```
GitHub Repo
     │
     ├── Push to main
     │        │
     │   GitHub Actions CI runs:
     │   ├── Backend test (PostgreSQL)
     │   ├── Frontend build check
     │   └── Docker image build
     │
     ├── Frontend ──► Vercel (auto-deploy on push)
     └── Backend  ──► Render (auto-deploy on push)
                           │
                       PostgreSQL DB
                       (Render add-on)
```

---

## 1. Local Development (Docker — Recommended)

> **Prerequisite:** Install WSL2 first (requires admin + restart)
> ```powershell
> # Run as Administrator in PowerShell
> wsl --install --no-distribution
> # Restart PC, then open Docker Desktop
> ```

```bash
# Clone repo
git clone https://github.com/YOUR_USERNAME/mediqueue.git
cd mediqueue

# Start everything (PostgreSQL + Backend + Frontend)
docker-compose up --build

# App running at:
# Frontend → http://localhost:5173
# Backend  → http://localhost:3000
# Health   → http://localhost:3000/api/health
```

**To stop:**
```bash
docker-compose down

# To also delete the database volume:
docker-compose down -v
```

---

## 2. Local Development (Without Docker)

```bash
cd backend
npm install
npx prisma db push        # creates SQLite dev.db
node prisma/seed.js       # loads sample data
npm run dev               # :3000

# New terminal:
cd frontend
npm install
npm run dev               # :5173
```

---

## 3. Deploy Backend on Render (Free)

### Step 1 — Create Render account
Go to [render.com](https://render.com) → Sign up with GitHub

### Step 2 — New Web Service
1. Click **"New +"** → **"Web Service"**
2. Connect your GitHub repo: `mediqueue`
3. Set these values:

| Field | Value |
|---|---|
| Name | `mediqueue-backend` |
| Root Directory | `backend` |
| Runtime | `Node` |
| Build Command | `npm install && npx prisma generate && npx prisma db push && node prisma/seed.js` |
| Start Command | `npm start` |

### Step 3 — Add PostgreSQL Database
1. Click **"New +"** → **"PostgreSQL"**
2. Name: `mediqueue-db`
3. Plan: Free
4. After it creates, copy the **Internal Database URL**

### Step 4 — Set Environment Variables
In your Web Service → Environment tab:

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `DATABASE_URL` | (paste Internal Database URL from step 3) |
| `JWT_SECRET` | (generate a random 64-char string) |
| `JWT_EXPIRES_IN` | `7d` |
| `FRONTEND_URL` | `https://mediqueue.vercel.app` |

### Step 5 — Deploy
Click **"Create Web Service"** → Render auto-deploys on every git push to main.

**Your backend URL:** `https://mediqueue-backend.onrender.com`

---

## 4. Deploy Frontend on Vercel (Free)

### Step 1 — Create Vercel account
Go to [vercel.com](https://vercel.com) → Sign up with GitHub

### Step 2 — Import Project
1. Click **"Add New Project"**
2. Import your `mediqueue` GitHub repo
3. Set **Root Directory** to `frontend`

### Step 3 — Set Environment Variables
In Vercel project → Settings → Environment Variables:

| Variable | Value |
|---|---|
| `VITE_API_BASE_URL` | `https://mediqueue-backend.onrender.com/api` |
| `VITE_SOCKET_URL` | `https://mediqueue-backend.onrender.com` |

### Step 4 — Deploy
Click **"Deploy"** → Vercel auto-deploys on every push.

**Your frontend URL:** `https://mediqueue.vercel.app`

---

## 5. GitHub Setup

```bash
cd mediqueue

# Initialize git
git init
git add .
git commit -m "feat: initial MediQueue MVP — full hospital queue management system"

# Create repo on github.com then:
git remote add origin https://github.com/YOUR_USERNAME/mediqueue.git
git branch -M main
git push -u origin main
```

After pushing, GitHub Actions will automatically:
- ✅ Run backend tests with real PostgreSQL
- ✅ Build the React frontend
- ✅ Verify Docker images build correctly

---

## 6. Update Backend URL After Deployment

Once Render gives you a URL, update `frontend/.env.production`:
```bash
VITE_API_BASE_URL=https://YOUR-APP.onrender.com/api
VITE_SOCKET_URL=https://YOUR-APP.onrender.com
```

---

## 7. Environment Variables Summary

### Backend (`.env`)
```
NODE_ENV=production
PORT=3000
DATABASE_URL=postgresql://...
JWT_SECRET=your-long-random-secret
JWT_EXPIRES_IN=7d
FRONTEND_URL=https://mediqueue.vercel.app
```

### Frontend (`.env.production`)
```
VITE_API_BASE_URL=https://mediqueue-backend.onrender.com/api
VITE_SOCKET_URL=https://mediqueue-backend.onrender.com
```
