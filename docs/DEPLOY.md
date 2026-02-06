# Deploy to Google Cloud

## Prerequisites

- [Google Cloud CLI](https://cloud.google.com/sdk/docs/install) installed
- Google Cloud project
- Billing enabled (Cloud Run has free tier)

## 1. Install gcloud (if not installed)

```bash
# Linux
curl https://sdk.cloud.google.com | bash
exec -l $SHELL
```

## 2. Login and Set Project

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
```

## 3. Enable APIs

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com
```

## 4. Deploy

**Option A: Using deploy script**

```bash
chmod +x deploy.sh
./deploy.sh
# Or with project: ./deploy.sh my-project-123
```

**Option B: Direct gcloud command**

```bash
gcloud run deploy x402-for-agents \
  --source . \
  --region us-central1 \
  --platform managed \
  --allow-unauthenticated
```

## 5. Set Environment Variables (optional)

For payment recipient and RPC:

```bash
gcloud run services update x402-for-agents \
  --region us-central1 \
  --set-env-vars "PAYMENT_RECIPIENT=0xYourWallet,BASE_SEPOLIA_RPC_URL=https://sepolia.base.org"
```

## 6. Get Service URL

```bash
gcloud run services describe x402-for-agents --region us-central1 --format 'value(status.url)'
```

## 7. Test

```bash
curl https://YOUR-URL.run.app/health
curl https://YOUR-URL.run.app/v1/catalog
```

## CI/CD with Cloud Build (optional)

```bash
gcloud builds submit --config cloudbuild.yaml
```
