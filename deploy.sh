# Deploy to Google Cloud Run - one command!
# Usage: ./deploy.sh

set -e

PROJECT_ID="your-project-id"           # Replace with your GCP project ID
REGION="us-central1"                   # Choose region close to you
SERVICE_NAME="farm-manager"
IMAGE_NAME="${REGION}-docker.pkg.dev/${PROJECT_ID}/farm-repo/${SERVICE_NAME}:latest"

echo "🔨 Building Docker image..."
docker build -t ${IMAGE_NAME} .

echo "🔑 Authenticating with Google Cloud..."
gcloud auth configure-docker ${REGION}-docker.pkg.dev

echo "📤 Pushing image to Artifact Registry..."
docker push ${IMAGE_NAME}

echo "🚀 Deploying to Cloud Run..."
gcloud run deploy ${SERVICE_NAME} \
  --image ${IMAGE_NAME} \
  --platform managed \
  --region ${REGION} \
  --allow-unauthenticated \
  --memory 512Mi \
  --cpu 1 \
  --min-instances 0 \
  --max-instances 3 \
  --port 8080 \
  --set-env-vars "NODE_ENV=production" \
  --set-secrets "DATABASE_URL=DATABASE_URL:latest"

echo "✅ Deployment complete!"
echo "🌐 Your app is live at:"
gcloud run services describe ${SERVICE_NAME} --region ${REGION} --format 'value(status.url)'
