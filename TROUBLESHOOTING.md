# 🛠️ Troubleshooting Guide

## Quick Diagnosis

Run this command to check your setup:
```bash
node diagnose.js
```

This will automatically check for common issues and tell you what's missing.

---

## Common Errors & Solutions

### ❌ Error: "DATABASE_URL is required"

**Cause:** Missing or empty `.env` file

**Solution:**
1. Create the .env file:
   ```bash
   cp .env.example .env
   ```

2. Get a free database URL from https://neon.tech:
   - Sign up (free)
   - Create a new project
   - Copy the connection string

3. Edit `.env` and paste your URL:
   ```
   DATABASE_URL="postgresql://username:password@ep-xxx.region.aws.neon.tech/neondb?sslmode=require"
   ```

4. Restart your dev server:
   ```bash
   npm run dev
   ```

---

### ❌ Error: "relation 'workers' does not exist"

**Cause:** Database tables haven't been created yet

**Solution:**
```bash
npx drizzle-kit push
```

This creates all the required tables in your database.

---

### ❌ Error: "npm: command not found" or "node: command not found"

**Cause:** Node.js is not installed or not in PATH

**Solution:**
1. Download Node.js 20 LTS from https://nodejs.org/
2. Install it
3. **Close and reopen your terminal/VS Code**
4. Verify installation:
   ```bash
   node --version
   npm --version
   ```

---

### ❌ Error: "EACCES: permission denied" on npm install

**Cause:** Permission issues with node_modules

**Solution:**

**On Mac/Linux:**
```bash
sudo rm -rf node_modules package-lock.json
npm install
```

**On Windows (Run as Administrator):**
```bash
rmdir /s /q node_modules
del package-lock.json
npm install
```

---

### ❌ Error: "Port 3000 is already in use"

**Cause:** Another application is using port 3000

**Solution:**

**Option 1: Use a different port**
```bash
npm run dev -- -p 3001
```
Then open http://localhost:3001

**Option 2: Kill the process using port 3000**

**On Mac/Linux:**
```bash
lsof -ti:3000 | xargs kill -9
```

**On Windows:**
```bash
netstat -ano | findstr :3000
taskkill /PID <PID> /F
```

---

### ❌ Error: "Module not found: Can't resolve 'drizzle-orm'"

**Cause:** Dependencies not installed

**Solution:**
```bash
npm install
```

Wait for it to complete (may take 1-2 minutes).

---

### ❌ Error: TypeScript errors in VS Code

**Cause:** TypeScript language server needs to be restarted

**Solution:**
1. In VS Code, press `Ctrl+Shift+P` (or `Cmd+Shift+P` on Mac)
2. Type "Restart" and select "TypeScript: Restart TS Server"
3. Wait a few seconds

If errors persist:
```bash
npm install
npm run typecheck
```

---

### ❌ Error: "self-signed certificate in certificate chain"

**Cause:** SSL certificate issues with Neon database

**Solution:**

Update your `.env` file:
```
DATABASE_URL="postgresql://username:password@host/dbname?sslmode=require"
```

Make sure `?sslmode=require` is at the end.

---

### ❌ Error: "Connection terminated unexpectedly"

**Cause:** Database connection timeout or Neon database is paused

**Solution:**

1. **Check if Neon database is active:**
   - Go to https://console.neon.tech
   - Click on your project
   - If it says "Paused", click "Resume"

2. **Add connection timeout to .env:**
   ```
   DATABASE_URL="postgresql://...?sslmode=require&connect_timeout=10"
   ```

3. **Restart the dev server:**
   ```bash
   npm run dev
   ```

---

### ❌ Error: "ENOENT: no such file or directory"

**Cause:** Missing files or wrong directory

**Solution:**

Make sure you're in the correct directory:
```bash
pwd  # Should show the farm-manager directory
ls   # Should show package.json, src/, etc.
```

If files are missing, re-download the project.

---

### ❌ App shows "Loading..." forever

**Cause:** Database connection issue or API errors

**Solution:**

1. **Check browser console (F12):**
   - Open DevTools
   - Go to Console tab
   - Look for red error messages

2. **Check Network tab:**
   - Go to Network tab
   - Refresh the page
   - Click on failed requests (red)
   - Check the Response tab for error details

3. **Common fixes:**
   - Make sure `.env` has correct DATABASE_URL
   - Run `npx drizzle-kit push` to create tables
   - Restart the dev server

---

### ❌ Error: "Invalid value for query parameter"

**Cause:** Malformed DATABASE_URL

**Solution:**

Check your `.env` file:
- URL should start with `postgresql://`
- Should end with `?sslmode=require`
- No extra spaces or quotes inside the URL
- Special characters in password should be URL-encoded

**Example of correct format:**
```
DATABASE_URL="postgresql://user:pass123@ep-xyz.region.aws.neon.tech/neondb?sslmode=require"
```

---

### ❌ VS Code shows red squiggly lines everywhere

**Cause:** TypeScript/ESLint not configured properly

**Solution:**

1. **Install VS Code extensions:**
   - ESLint
   - Prettier
   - Tailwind CSS IntelliSense

2. **Restart TypeScript server:**
   - `Ctrl+Shift+P` → "TypeScript: Restart TS Server"

3. **Reload VS Code window:**
   - `Ctrl+Shift+P` → "Developer: Reload Window"

---

### ❌ Error: "Cannot find module '@/db'"

**Cause:** TypeScript path aliases not working

**Solution:**

1. Check `tsconfig.json` has:
   ```json
   {
     "compilerOptions": {
       "paths": {
         "@/*": ["./src/*"]
       }
     }
   }
   ```

2. Restart VS Code or TypeScript server

---

### ❌ Error during `npx drizzle-kit push`

**Cause:** Database connection or permission issues

**Solution:**

1. **Verify DATABASE_URL in .env:**
   ```bash
   cat .env
   ```

2. **Test connection manually:**
   ```bash
   npx drizzle-kit studio
   ```
   This opens a database UI at http://localhost:4983

3. **Check Neon console:**
   - Go to https://console.neon.tech
   - Check for any errors or paused state

---

## 🚨 Still Having Issues?

### Collect Debug Information

Run these commands and share the output:

```bash
# 1. Run diagnostic
node diagnose.js

# 2. Check Node version
node --version
npm --version

# 3. Check if .env exists
cat .env

# 4. Try to start and capture errors
npm run dev 2>&1 | tee error.log
```

### Common Mistakes Checklist

- [ ] Did you run `npm install`?
- [ ] Did you create `.env` file with DATABASE_URL?
- [ ] Did you run `npx drizzle-kit push`?
- [ ] Is your Neon database active (not paused)?
- [ ] Are you in the correct project directory?
- [ ] Is Node.js version 20 or higher?
- [ ] Did you restart VS Code after installing Node.js?

---

## 📞 Need More Help?

If you're still stuck:

1. **Run the diagnostic tool:**
   ```bash
   node diagnose.js
   ```

2. **Check browser console (F12) for errors**

3. **Share these details:**
   - Output of `node diagnose.js`
   - Error messages from terminal
   - Error messages from browser console
   - Your operating system (Windows/Mac/Linux)
   - Node.js version (`node --version`)

---

## 🎯 Quick Fix Commands

If you want to start fresh:

```bash
# Delete everything and start over
rm -rf node_modules .next package-lock.json
npm install
cp .env.example .env
# Edit .env and add your DATABASE_URL
npx drizzle-kit push
npm run dev
```

This solves 90% of issues!
