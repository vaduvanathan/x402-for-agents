# CI/CD — Deploy from GitHub to Google Cloud

Two options for continuous deployment when you push to `main`:

---

## Option 1: GitHub Actions (Recommended)

Deploys on every push to `main`. Runs in GitHub, uses your GCP credentials.

### 1. Create a Service Account in GCP

```bash
# Set your project
export PROJECT_ID=your-gcp-project-id

# Create service account
gcloud iam service-accounts create github-deployer \
  --display-name="GitHub Deployer" \
  --project=$PROJECT_ID

# Grant Cloud Run Admin
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:github-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/run.admin"

# Grant Service Account User (to deploy as default compute SA)
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:github-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"

# Grant Storage Admin (for pushing images)
gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:github-deployer@${PROJECT_ID}.iam.gserviceaccount.com" \
  --role="roles/storage.admin"

# Create key and save to file
gcloud iam service-accounts keys create github-deployer-key.json \
  --iam-account=github-deployer@${PROJECT_ID}.iam.gserviceaccount.com

# Copy the JSON content - you'll add it to GitHub Secrets
cat github-deployer-key.json
# Then delete the file: rm github-deployer-key.json
```

### 2. Add GitHub Secrets

In your repo: **Settings** → **Secrets and variables** → **Actions** → **New repository secret**

| Secret Name | Value |
|-------------|-------|
| `GCP_PROJECT_ID` | Your GCP project ID (e.g. `my-project-123`) |
| `GCP_SA_KEY` | Full contents of `github-deployer-key.json` |
| `PAYMENT_RECIPIENT` | `0xc9E64046f352C5e8C5cE9B3f3842b73ecc48917b` |

### 3. Enable APIs (one-time)

```bash
gcloud services enable run.googleapis.com cloudbuild.googleapis.com artifactregistry.googleapis.com --project=$PROJECT_ID
```

### 4. Push to Main

Push any change to `main` — the workflow will deploy automatically.

Or trigger manually: **Actions** → **Deploy to Google Cloud Run** → **Run workflow**

---

## Option 2: Cloud Build Triggers

Connect GitHub to GCP. Cloud Build runs on every push.

### 1. Connect GitHub to Cloud Build

1. Go to [Google Cloud Console](https://console.cloud.google.com) → **Cloud Build** → **Triggers**
2. Click **Connect Repository**
3. Select **GitHub** (first connection) or **GitHub (Cloud Build GitHub App)**
4. Authenticate with GitHub, select `vaduvanathan/x402-for-agents`
5. Connection created

### 2. Create Trigger

1. **Create Trigger**
2. **Name:** `deploy-x402-for-agents`
3. **Event:** Push to a branch
4. **Source:** `vaduvanathan/x402-for-agents`, branch `^main$`
5. **Configuration:** Cloud Build configuration file
6. **Location:** Repository
7. **Cloud Build config:** `cloudbuild.yaml`
8. (Optional) **Substitution variables:** Add `_PAYMENT_RECIPIENT` = `0xc9E64046f352C5e8C5cE9B3f3842b73ecc48917b` to override
9. **Create**

### 3. Grant Cloud Build Permissions

Cloud Build's service account needs Cloud Run deploy access:

```bash
export PROJECT_NUMBER=$(gcloud projects describe $PROJECT_ID --format='value(projectNumber)')

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com" \
  --role="roles/run.admin"

gcloud projects add-iam-policy-binding $PROJECT_ID \
  --member="serviceAccount:${PROJECT_NUMBER}@cloudbuild.gserviceaccount.com" \
  --role="roles/iam.serviceAccountUser"
```

### 4. Push to Main

Push to `main` — Cloud Build runs and deploys.

---

## Verify Deployment

```bash
# Get your service URL
gcloud run services describe x402-for-agents --region us-central1 --format 'value(status.url)'

# Test
curl https://YOUR-URL.run.app/health
curl https://YOUR-URL.run.app/v1/catalog
```
