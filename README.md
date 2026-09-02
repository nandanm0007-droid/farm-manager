# 🌾 Farm Manager - Worker Analysis System

A full-stack web app for farm owners to track workers, wages (hourly-based), attendance, food, loans, and payments.

## ✨ Features

- 🔐 **Email Authentication** - Register/Login with your email; your farm data is private to your account
- 👥 **Worker Management** - Add workers with customizable wages
- ⏰ **Hourly Attendance** - 8 hours = full day, pro-rated for partial hours
- 🍱 **Food Tracking** - +₹50 bonus when food is NOT provided
- 💰 **Wage Payments** - Record payments and track outstanding balances
- 💳 **Loan System** - Issue loans with optional interest (flat or monthly)
- 📊 **Dashboard** - Real-time analytics and summaries

## 🚀 Quick Start (5 minutes)

### Prerequisites
- **Node.js 20+**: https://nodejs.org
- **Git**: https://git-scm.com

### 1. Get a FREE Database
Go to **https://neon.tech** → Sign up → Create project → Copy the connection string.

### 2. Install & Run
```bash
# Clone or download the project
cd farm-manager

# Create .env file
cp .env.example .env
# Then edit .env and paste your Neon DATABASE_URL
# (AUTH_SECRET is generated for you automatically on first setup)

# Install dependencies
npm install

# Create database tables
npx drizzle-kit push

# Start the app
npm run dev
```

### 3. Open http://localhost:3000 🎉

**First time?** Click **"Create Account"** and sign up with your email. Your workers, attendance, wages and loans are saved to your account — only you can see them. Next time, just **Login** with the same email.

## 🔐 Authentication

- Each farm owner signs up with an **email + password**.
- Passwords are hashed securely (scrypt) and never stored in plain text.
- Sessions use a signed, httpOnly cookie (`fm_session`), valid for 30 days.
- All API routes verify your session, and all records are scoped to your account email — so **no one else can see or modify your farm data**.
- `AUTH_SECRET` in `.env` signs your session cookies. Keep it secret; change it only when you want to invalidate everyone's sessions.

## 📖 Detailed Guides

- **[LOCAL_SETUP.md](./LOCAL_SETUP.md)** - Complete setup with troubleshooting
- **[DEPLOYMENT.md](./DEPLOYMENT.md)** - Deploy to Vercel/Google Cloud for free

## 🌐 Free Deployment Options

| Service | Cost | Setup Time |
|---------|------|------------|
| **Vercel + Neon** | ₹0/month | 5 minutes ⭐ Easiest |
| **Netlify + Neon** | ₹0/month | 5 minutes |
| **Google Cloud Run** | ₹0/month | 20 minutes |

See [DEPLOYMENT.md](./DEPLOYMENT.md) for step-by-step instructions.

## 🛠️ Tech Stack

- **Frontend:** Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS
- **Backend:** Next.js API Routes
- **Database:** PostgreSQL with Drizzle ORM
- **Icons:** Lucide React

## 💡 Wage Rules

| Worker | Base Wage (8 hrs) | Hourly Rate | No-Food Bonus |
|--------|-------------------|-------------|---------------|
| Male | ₹500 (customizable) | ₹62.50/hr | +₹50/day |
| Female | ₹350 (customizable) | ₹43.75/hr | +₹50/day |

*Owners can customize wages per worker.*

## 🐛 Troubleshooting

### App shows "Loading..." forever
→ **Database not connected!** See [LOCAL_SETUP.md](./LOCAL_SETUP.md) Step 3.

### Error: "DATABASE_URL is required"
→ Create a `.env` file with your database URL.

### Error: "relation workers does not exist"
→ Run `npx drizzle-kit push` to create tables.

## 📝 License

MIT - Free to use for your farm!
