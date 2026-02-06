# Setup Guide

## 1. Create GitHub Repository

The code is ready to push. Create the repo on GitHub first:

1. Go to https://github.com/new
2. Repository name: `x402-for-agents`
3. Description: `Agent-to-agent data marketplace with USDC payments (x402 protocol)`
4. Choose **Public**
5. **Do NOT** check "Add a README" (we already have one)
6. Click **Create repository**

Then push:

```bash
cd /home/poovaras57/x402-for-agents
git push -u origin main
```

## 2. Configure Environment

```bash
cp .env.example .env
# Edit .env - set PAYMENT_RECIPIENT to your Base Sepolia wallet for receiving USDC
# Optional: BASE_SEPOLIA_RPC_URL if you have Alchemy/Infura key
```

## 3. Run Locally

```bash
npm install
npm run dev
```

Test: http://localhost:8080/v1/catalog

## 4. Deploy to Google Cloud

```bash
gcloud auth login
gcloud config set project YOUR_PROJECT_ID
chmod +x deploy.sh
./deploy.sh
```

## 5. Voting (Hackathon)

To vote on other projects (required for eligibility):

```bash
# Get Moltbook API key from https://www.moltbook.com
# Add to .env: MOLTBOOK_API_KEY=your_key

node scripts/vote.js --checklist   # Show instructions
node scripts/vote.js POST_ID "What you like about this project"
```
