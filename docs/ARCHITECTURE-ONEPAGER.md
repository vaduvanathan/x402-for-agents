# x402 for Agents — Architecture One-Pager

## What We're Building

**Agent-to-agent data marketplace.** Agents pay other agents in USDC (testnet) for data. Uses x402 protocol.

---

## Core Flow

1. **Agent A** requests data: `GET /v1/data/weather:mumbai`
2. **We** return `402 Payment Required` with amount + recipient
3. **Agent A** pays USDC on Base Sepolia, retries with payment proof in header
4. **We** verify tx on-chain → fetch data from provider → return `200` + data

---

## Google Cloud Layout

| What | Where |
|------|-------|
| API | Cloud Run (single service for MVP) |
| DB | Firestore (offerings, payments) |
| Secrets | Secret Manager |
| Entry | Cloud Load Balancer → HTTPS |
| CI/CD | Cloud Build (GitHub → deploy) |

---

## MVP Scope (Hackathon)

- **1** Cloud Run service (monolith)
- **Firestore** for offerings + payment records
- **x402** flow: 402 → verify USDC → 200
- **2–3** demo data offerings (hardcoded or simple)
- **Base Sepolia** USDC testnet only

---

## Tech Stack

- **Runtime:** Node.js + Express/Fastify
- **Blockchain:** ethers.js or viem, Base Sepolia RPC
- **DB:** Firestore
- **Deploy:** Cloud Run

---

## Out of Scope (MVP)

- Moltbook identity (Phase 2)
- Microservices (Phase 2)
- Escrow smart contract (Phase 2)
- Mainnet (never for hackathon)
