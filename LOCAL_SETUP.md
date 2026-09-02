# 🖥️ Local Setup Guide — Run on Your Computer

## ⚠️ Why does my app show "Loading..." forever?

**Answer:** The database isn't connected! Your frontend is waiting for data from the database, but the database connection failed silently.

**Fix:** Follow the steps below to set up a free PostgreSQL database and connect it.

---

## 📋 Prerequisites (Install These First)

### 1. Node.js (version 20 or higher)
- Download: https://nodejs.org/ (choose the LTS version)
- Verify installation:
  ```bash
  node --version    # Should show v20.x.x or higher
  npm --version     # Should show 10.x.x or higher
  ```

### 2. Git
- Download: https://git-scm.com/downloads
- Verify:
  ```bash
  git --version
  ```

### 3. A Code Editor
- **VS Code** (recommended): https://code.visualstudio.com/

---

## 🗄️ Step 1: Get FREE PostgreSQL Database (Neon.tech)

This is the **easiest way** — no need to install PostgreSQL locally!

1. Go to **https://neon.tech**
2. Click **"Sign Up"** → **"Continue with GitHub"**
3. Click **"Create Project"**:
   - Project name: `farm-manager`
   - Region: Choose closest to you
   - PostgreSQL version: 16 (default)
4. **Copy the connection string** (looks like):
   ```
   postgresql://username:password@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require
   ```
5. **Save it!** You'll need it in the next steps.

---

## 📥 Step 2: Download Your Project

Since your code is in this sandbox, download it first:

### Option A: Download as ZIP (Easiest)
In the sandbox, create a downloadable archive:
```bash
tar -czf farm-manager.tar.gz --exclude=node_modules --exclude=.next --exclude=.git .
```
Download `farm-manager.tar.gz` and extract it on your computer.

### Option B: Clone from GitHub (if you already pushed it)
```bash
git clone https://github.com/YOUR_USERNAME/farm-manager.git
cd farm-manager
```

---

## ⚙️ Step 3: Configure Your Project

### 1. Open Terminal in Your Project Folder
```bash
cd farm-manager
```

### 2. Create the `.env` File
**On Mac/Linux:**
```bash
cp .env.example .env
```

**On Windows (PowerShell):**
```powershell
Copy-Item .env.example .env
```

**Or manually:** Create a file named `.env` in your project root with this content:
```
DATABASE_URL="postgresql://your_username:your_password@ep-xxxx.region.aws.neon.tech/neondb?sslmode=require"
```

**Replace** the placeholder URL with your actual Neon connection string from Step 1.

---

## 📦 Step 4: Install Dependencies

```bash
npm install
```

Wait for it to complete (~1-2 minutes).

**Common errors and fixes:**

| Error | Fix |
|-------|-----|
| `npm: command not found` | Install Node.js from https://nodejs.org |
| `EACCES permission denied` | Run terminal as administrator (Windows) or use `sudo` (Mac/Linux) |
| `npm ERR! network` | Check your internet connection |

---

## 🗃️ Step 5: Push Schema to Database (CRITICAL!)

This creates the tables in your database:

**On Mac/Linux:**
```bash
npx drizzle-kit push
```

**On Windows PowerShell:**
```powershell
npx drizzle-kit push
```

**Expected output:**
```
[✓] Pulling schema from database...
[✓] Changes applied
```

**If you get an error:**
- Check your `DATABASE_URL` in `.env` is correct
- Make sure the URL has `?sslmode=require` at the end
- Verify Neon project is running (not paused)

---

## 🚀 Step 6: Run Locally!

```bash
npm run dev
```

**Expected output:**
```
▲ Next.js 16.x.x
- Local:   http://localhost:3000
✓ Starting...
✓ Ready in X.Xs
```

### 🎉 Open http://localhost:3000 in your browser

**It should work now!** If you still see "Loading..." forever:

1. Open browser DevTools (F12)
2. Go to **Network** tab
3. Refresh the page
4. Look for failed requests (red) — usually `/api/analytics` or `/api/workers`
5. Click on the failed request → Response tab shows the actual error

---

## 🐛 Troubleshooting "Still Loading"

### Problem 1: "DATABASE_URL is required" error
**Fix:** You forgot to create `.env` file. Go back to Step 3.

### Problem 2: "Connection refused" or timeout
**Fix:** 
- Check internet connection
- Verify Neon URL is correct
- Try adding `&connect_timeout=10` to your DATABASE_URL

### Problem 3: "relation workers does not exist"
**Fix:** You didn't run `npx drizzle-kit push`. Go back to Step 5.

### Problem 4: Port 3000 already in use
**Fix:**
```bash
npm run dev -- -p 3001
```
Then visit http://localhost:3001

### Problem 5: Blank white screen
**Fix:** Check browser console (F12 → Console tab) for errors. Usually means missing env variables.

---

## 📤 Step 7: Push to GitHub

### 1. Create a GitHub Account
If you don't have one: https://github.com/signup

### 2. Create a New Repository
- Go to: https://github.com/new
- Repository name: `farm-manager`
- Make it **Public** or **Private** (your choice)
- **DO NOT** initialize with README
- Click "Create repository"

### 3. Push Your Code
In your project terminal:

```bash
# Initialize git (if not already done)
git init

# Add all files
git add .

# Commit
git commit -m "Initial commit: Farm Manager app"

# Set main branch
git branch -M main

# Connect to GitHub (replace YOUR_USERNAME)
git remote add origin https://github.com/YOUR_USERNAME/farm-manager.git

# Push!
git push -u origin main
```

When prompted, log in with your GitHub credentials.

**Success!** Your code is now on GitHub.

---

## 🌐 Step 8: Deploy to Vercel (FREE Public Hosting)

### 1. Sign Up for Vercel
- Go to: https://vercel.com
- Click **"Sign Up"** → **"Continue with GitHub"**
- Authorize Vercel to access your GitHub

### 2. Import Your Project
- Click **"Add New..." → "Project"**
- Find your `farm-manager` repository
- Click **"Import"**

### 3. Add Environment Variable (CRITICAL!)
Before clicking Deploy:

1. Click **"Environment Variables"**
2. Add:
   - **Key:** `DATABASE_URL`
   - **Value:** Your Neon connection string (same as your local `.env`)
   - **Environments:** Check all three (Production, Preview, Development)
3. Click **"Save"**

### 4. Deploy
- Click **"Deploy"**
- Wait 2-3 minutes ⏳
- ✅ You'll get a URL like: `https://farm-manager-xxxx.vercel.app`

### 5. Push Schema to Production Database
Your local database already has the schema (from Step 5), and Vercel uses the same Neon database, so **you're done!**

**If you used different databases for local and production:**
```bash
DATABASE_URL="your-production-url" npx drizzle-kit push
```

---

## ✅ Verification Checklist

- [ ] Node.js installed (`node --version` works)
- [ ] Git installed (`git --version` works)
- [ ] Neon database created (got connection string)
- [ ] `.env` file exists with DATABASE_URL
- [ ] `npm install` completed successfully
- [ ] `npx drizzle-kit push` showed "Changes applied"
- [ ] `npm run dev` starts without errors
- [ ] http://localhost:3000 loads (not stuck on "Loading...")
- [ ] Code pushed to GitHub
- [ ] Deployed on Vercel with DATABASE_URL env var
- [ ] Vercel URL is publicly accessible

---

## 💰 Cost Summary

| Service | Cost |
|---------|------|
| Node.js | Free |
| Git | Free |
| GitHub | Free |
| Neon PostgreSQL | Free (0.5GB storage) |
| Vercel Hosting | Free (100GB bandwidth) |
| **TOTAL** | **₹0** 🎉 |

---

## 🆘 Still Having Issues?

### Show me the actual error!
1. Open your browser
2. Press **F12** (DevTools)
3. Go to **Console** tab
4. Refresh the page
5. Copy any red error messages
6. Share them with me

### Check API responses
1. In DevTools, go to **Network** tab
2. Refresh the page
3. Click on any red (failed) requests
4. Check the **Response** tab for the real error

### Common errors and fixes

| Error Message | Solution |
|---------------|----------|
| `DATABASE_URL is required` | Create `.env` file (Step 3) |
| `connection refused` | Check Neon URL, ensure project is running |
| `relation "workers" does not exist` | Run `npx drizzle-kit push` (Step 5) |
| `self-signed certificate` | Add `?sslmode=require` to URL |
| `module not found` | Run `npm install` again |
| `ECONNRESET` | Neon database paused — visit neon.tech to wake it up |

---

## 🎯 Quick Reference Commands

```bash
# Start development server
npm run dev

# Build for production (test locally)
npm run build && npm run start

# Push schema changes to database
npx drizzle-kit push

# Create a database migration (advanced)
npx drizzle-kit generate

# Push code to GitHub
git add .
git commit -m "Your message"
git push

# Check Node version
node --version

# Check npm packages
npm list
```

---

## 🎓 Next Steps After Deployment

1. **Add a custom domain** (optional, costs ~₹500/year)
2. **Add password protection** so only you can access it
3. **Set up automatic backups** of your Neon database
4. **Share the URL** with your team

**Need help with any of these? Just ask!** 🚀
