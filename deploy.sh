#!/bin/bash
# Deploy x402-for-agents to Google Cloud Run
# Prerequisites: gcloud CLI, project set (gcloud config set project PROJECT_ID)

set -e
PROJECT_ID=${1:-$(gcloud config get-value project 2>/dev/null)}

if [ -z "$PROJECT_ID" ]; then
  echo "Usage: ./deploy.sh [PROJECT_ID]"
  echo "Or: gcloud config set project YOUR_PROJECT_ID"
  exit 1
fi

echo "Deploying to project: $PROJECT_ID"

# Enable APIs
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --project="$PROJECT_ID"

# Deploy from source (builds Dockerfile, deploys to Cloud Run)
gcloud run deploy x402-for-agents \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated \
  --project "$PROJECT_ID"

echo "Done! Get URL with: gcloud run services describe x402-for-agents --region us-central1 --format 'value(status.url)'"
