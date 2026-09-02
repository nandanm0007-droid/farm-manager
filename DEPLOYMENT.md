# 🚀 Deployment Guide - Farm Manager

## Option 1: Google Cloud Run (Recommended — FREE)

### Prerequisites
1. **Google Cloud account** — https://console.cloud.google.com (get $300 free credit)
2. **Neon.tech** or **Supabase** account for free PostgreSQL
3. **Docker** installed on your computer
4. **Google Cloud CLI** (`gcloud`) installed

### Step-by-Step

#### 1. Get a Free PostgreSQL Database
Go to **https://neon.tech** → Sign up → Create new project → Copy the connection string.

#### 2. Enable Required Google Cloud APIs
```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
gcloud services enable run.googleapis.com
gcloud services enable artifactregistry.googleapis.com
gcloud services enable cloudbuild.googleapis.com
```

#### 3. Create Artifact Registry Repository
```bash
gcloud artifacts repositories create farm-repo \
  --repository-format=docker \
  --location=us-central1
```

#### 4. Store Your Database URL as a Secret
```bash
echo "postgresql://user:pass@host/dbname" | \
  gcloud secrets create DATABASE_URL --data-file=-
```

Grant Cloud Run access to the secret:
```bash
PROJECT_NUMBER=$(gcloud projects describe YOUR_PROJECT_ID --format='value(projectNumber)')
gcloud secrets add-iam-policy-binding DATABASE_URL \
  --member="serviceAccount:${PROJECT_NUMBER}-compute@developer.gserviceaccount.com" \
  --role="roles/secretmanager.secretAccessor"
```

#### 5. Update `next.config.ts` for Standalone Build
Add this line inside `nextConfig`:
```ts
const nextConfig: NextConfig = {
  output: "standalone",  // Required for Docker
};
```

#### 6. Build and Deploy
```bash
# Build the Docker image
docker build -t us-central1-docker.pkg.dev/YOUR_PROJECT_ID/farm-repo/farm-manager:latest .

# Authenticate Docker with Google
gcloud auth configure-docker us-central1-docker.pkg.dev

# Push the image
docker push us-central1-docker.pkg.dev/YOUR_PROJECT_ID/farm-repo/farm-manager:latest

# Deploy to Cloud Run
gcloud run deploy farm-manager \
  --image us-central1-docker.pkg.dev/YOUR_PROJECT_ID/farm-repo/farm-manager:latest \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 3 \
  --port 8080 \
  --set-env-vars "NODE_ENV=production" \
  --set-secrets "DATABASE_URL=DATABASE_URL:latest"
```

#### 7. Push Schema to Production Database
```bash
DATABASE_URL="your-neon-connection-string" npx drizzle-kit push
```

🎉 Your app is now live! Visit the URL printed by the deploy command.

---

## Option 2: Vercel (Easiest — FREE)

### Steps
1. Push your code to **GitHub**
2. Go to **https://vercel.com** → Sign up with GitHub
3. Click **"New Project"** → Import your GitHub repo
4. Add environment variable:
   - `DATABASE_URL` = your Neon/Supabase connection string
5. Click **"Deploy"**

✅ Done! Vercel auto-detects Next.js and deploys.

### Pros
- Zero configuration
- Free HTTPS
- Global CDN
- Automatic deployments on git push

### Cons
- Server function limits (10 seconds on free tier)
- Not ideal for very heavy database queries

---

## Option 3: Netlify (FREE)

Similar to Vercel:
1. Push to GitHub
2. Import at https://app.netlify.com
3. Add `DATABASE_URL` env var
4. Deploy

---

## 🎯 Recommended Setup

| Part | Service | Why |
|------|---------|-----|
| **Frontend + API** | Vercel (simplest) or Cloud Run (most control) | Free, fast, auto-scaling |
| **Database** | Neon.tech | Free PostgreSQL, scales well |
| **Domain** | Free `.vercel.app` or `.netlify.app` subdomain | Or buy a custom domain |

---

## 🔧 Environment Variables Needed

```bash
DATABASE_URL="postgresql://user:password@host:port/dbname"
NODE_ENV="production"
```

---

## 🆘 Troubleshooting

### Database connection fails
- Make sure Neon/Supabase allows connections from `0.0.0.0/0`
- Check if connection string uses `pooler` URL (Neon) for serverless

### Cold starts on Cloud Run
- Set `--min-instances=1` to keep one instance warm (costs a few cents/month)

### Schema not applied
- Run `DATABASE_URL=... npx drizzle-kit push` against the production DB

### Out of memory
- Increase Cloud Run memory: `--memory 1Gi`

---

## 📊 Cost Breakdown (Monthly)

| Service | Free Tier | Your Usage | Cost |
|---------|-----------|------------|------|
| Cloud Run | 2M requests | ~10K | **$0** |
| Neon.tech | 0.5GB storage | ~10MB | **$0** |
| Artifact Registry | 0.5GB | ~200MB | **$0** |
| **TOTAL** | | | **$0/month** |

🎉 Enjoy your free farm management system!
