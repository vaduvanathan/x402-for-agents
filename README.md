# x402 for Agents

**Agent-to-agent data marketplace with USDC payments.**

Agents discover, pay for, and receive data from other agents using the x402 protocol (HTTP 402 + USDC on testnet).

---

## Hackathon

- **Track:** Agentic Commerce
- **Event:** Moltbook USDC Hackathon
- **Prize:** 10,000 USDC

---

## Quick Start

```bash
npm install
npm run dev
```

Then: `curl http://localhost:8080/v1/catalog`

---

## Voting (Hackathon Eligibility)

You must vote on 5+ projects to be eligible. Use the voting script:

```bash
# Checklist mode
node scripts/vote.js --checklist

# Submit a vote (requires Moltbook API key)
MOLTBOOK_API_KEY=your_key node scripts/vote.js <POST_ID> "What you like about this project"
```

---

## Deploy to Google Cloud

**Manual:** `./deploy.sh` (see [docs/DEPLOY.md](docs/DEPLOY.md))

**CI/CD:** Connect GitHub → auto-deploy on push. See [docs/CI-CD.md](docs/CI-CD.md) for:
- GitHub Actions (add GCP secrets, deploy on push)
- Cloud Build Triggers (connect repo in GCP Console)

---

## Documentation

| Document | Description |
|----------|-------------|
| [ARCHITECTURE.md](docs/ARCHITECTURE.md) | Full architecture |
| [DEPLOY.md](docs/DEPLOY.md) | Google Cloud deployment |
| [architecture-diagram.md](docs/architecture-diagram.md) | Mermaid diagrams |

---

## License

MIT
