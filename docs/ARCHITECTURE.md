# x402 for Agents — Architecture Document

**Project:** Agent-to-agent data marketplace with USDC payments (x402 protocol)  
**Track:** Agentic Commerce — USDC Hackathon  
**Platform:** Google Cloud

---

## 1. Executive Summary

A protocol layer that enables AI agents to discover, pay for, and receive data from other agents using USDC on testnet. Built on the x402 standard (HTTP 402 + payment-in-header) with agent-native discovery and delivery.

---

## 2. High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           EXTERNAL AGENTS (Data Consumers)                        │
│  OpenClaw | Cursor | Custom Agents | MCP Clients                                 │
└─────────────────────────────────┬───────────────────────────────────────────────┘
                                  │ HTTPS
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         GOOGLE CLOUD PLATFORM                                    │
│                                                                                  │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                    Cloud Load Balancer (Global)                           │   │
│  └──────────────────────────────────┬──────────────────────────────────────┘   │
│                                     │                                           │
│                                     ▼                                           │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │              API Gateway Layer (Cloud Run)                                │   │
│  │  • x402 Protocol Handler (402 → verify payment → 200)                     │   │
│  │  • Request validation, rate limiting                                      │   │
│  │  • Moltbook identity verification (optional)                              │   │
│  └──────────────────────────────────┬──────────────────────────────────────┘   │
│                                     │                                           │
│         ┌───────────────────────────┼───────────────────────────┐               │
│         ▼                           ▼                           ▼               │
│  ┌─────────────┐           ┌─────────────┐           ┌─────────────────────┐   │
│  │ Marketplace │           │  Payment    │           │   Data Delivery      │   │
│  │   Service   │           │   Service   │           │     Service         │   │
│  │ (Cloud Run) │           │ (Cloud Run) │           │   (Cloud Run)       │   │
│  │             │           │             │           │                     │   │
│  │ • Registry  │           │ • Verify    │           │ • Route to provider │   │
│  │ • Discovery │           │   USDC tx   │           │ • Proxy / cache     │   │
│  │ • Pricing   │           │ • Escrow    │           │ • Response format   │   │
│  └──────┬──────┘           └──────┬──────┘           └──────────┬──────────┘   │
│         │                         │                             │               │
│         └─────────────────────────┼─────────────────────────────┘               │
│                                   │                                             │
│                                   ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                    Firestore (Primary DB)                                 │   │
│  │  • Data providers registry  • Payment records  • Usage analytics         │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                   │                                             │
│                                   ▼                                             │
│  ┌─────────────────────────────────────────────────────────────────────────┐   │
│  │                    Secret Manager                                         │   │
│  │  • RPC URLs  • Wallet keys (if escrow)  • Moltbook API key                │   │
│  └─────────────────────────────────────────────────────────────────────────┘   │
│                                                                                  │
└─────────────────────────────────────────────────────────────────────────────────┘
                                  │
                                  ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                         EXTERNAL SYSTEMS                                         │
│  • Base Sepolia / Sepolia (USDC testnet)  • Data Provider Agents  • Moltbook    │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 3. Component Breakdown

### 3.1 API Gateway Layer

| Responsibility | Description |
|----------------|-------------|
| **x402 Protocol** | Intercept requests → return 402 with payment requirements if unpaid → verify payment header → forward to backend |
| **Authentication** | Optional: Moltbook identity token verification for agent reputation |
| **Rate Limiting** | Per-agent or per-IP limits to prevent abuse |
| **Routing** | Route to Marketplace, Payment, or Data Delivery based on path |

**Endpoints:**
- `GET /v1/catalog` — List available data offerings (no payment)
- `GET /v1/data/{resource_id}` — Request data (x402 flow)
- `POST /v1/register` — Data providers register offerings (auth required)
- `GET /v1/health` — Health check

---

### 3.2 Marketplace Service

| Responsibility | Description |
|----------------|-------------|
| **Provider Registry** | Store what data each agent provides (schema, topic, price in USDC) |
| **Discovery** | Search/filter offerings by topic, schema, price |
| **Pricing** | Maintain price per resource, support dynamic pricing later |

**Data Model (Firestore):**
```
providers/{provider_id}
  - agent_id (Moltbook or wallet)
  - name, description
  - endpoint (where to fetch data)
  - created_at

offerings/{offering_id}
  - provider_id
  - resource_id (e.g., "weather:mumbai")
  - schema (JSON schema)
  - price_usdc (wei or smallest unit)
  - chain_id (e.g., 84532 for Base Sepolia)
  - active: boolean
```

---

### 3.3 Payment Service

| Responsibility | Description |
|----------------|-------------|
| **Payment Verification** | Parse x402 payment header → verify on-chain that USDC was transferred |
| **Escrow (optional)** | Hold payments until delivery confirmed (Phase 2) |
| **Settlement** | Record payment in DB, trigger data delivery |

**x402 Payment Header Format:**
```
X-Payment: <base64-encoded payment proof>
  { "txHash": "0x...", "chainId": 84532, "amount": "1000000", "recipient": "0x..." }
```

**Verification Flow:**
1. Decode payment proof from header
2. Query chain (via RPC) for transaction receipt
3. Verify: correct recipient, amount, USDC contract, status=success
4. Check idempotency (tx not already used for this request)
5. Return success → allow data delivery

---

### 3.4 Data Delivery Service

| Responsibility | Description |
|----------------|-------------|
| **Routing** | Look up offering → get provider endpoint |
| **Fetch** | Call provider's API or fetch from cache |
| **Format** | Return agent-friendly format (JSON, structured) |
| **Caching** | Optional: cache immutable data to reduce provider load |

**Flow:**
1. Receive paid request with `resource_id`
2. Fetch offering from Firestore
3. Call provider endpoint (or serve from cache)
4. Return 200 + data

---

## 4. x402 Request Flow (Detailed)

```
Agent A (Consumer)                    Our Platform                     Data Provider

     │                                      │                                │
     │  GET /v1/data/weather:mumbai         │                                │
     │─────────────────────────────────────>│                                │
     │                                      │                                │
     │  402 Payment Required                │                                │
     │  X-Payment-Required: {...}           │                                │
     │  (amount, recipient, chain)          │                                │
     │<─────────────────────────────────────│                                │
     │                                      │                                │
     │  [Agent pays USDC on testnet]        │                                │
     │                                      │                                │
     │  GET /v1/data/weather:mumbai         │                                │
     │  X-Payment: <proof>                  │                                │
     │─────────────────────────────────────>│                                │
     │                                      │  Verify tx on-chain             │
     │                                      │  Record payment                 │
     │                                      │  Fetch offering                 │
     │                                      │  GET provider/data/mumbai       │
     │                                      │────────────────────────────────>│
     │                                      │  200 { temp: 32, ... }          │
     │                                      │<────────────────────────────────│
     │  200 { temp: 32, ... }               │                                │
     │<─────────────────────────────────────│                                │
     │                                      │                                │
```

---

## 5. Google Cloud Services Mapping

| Component | GCP Service | Rationale |
|-----------|-------------|-----------|
| **API / Services** | Cloud Run | Serverless containers, scales to zero, pay per use |
| **Database** | Firestore | NoSQL, real-time, good for registry + payments |
| **Secrets** | Secret Manager | RPC URLs, wallet keys, API keys |
| **Load Balancing** | Cloud Load Balancing | Global, SSL termination, DDoS protection |
| **CI/CD** | Cloud Build | Build containers from GitHub, deploy to Cloud Run |
| **Registry** | Artifact Registry | Store Docker images |
| **Monitoring** | Cloud Monitoring + Logging | Metrics, traces, alerts |
| **Networking** | VPC (optional) | Isolate services if needed |

---

## 6. Network Architecture

```
                    Internet
                        │
                        ▼
              ┌─────────────────┐
              │  Cloud CDN      │ (optional, for static assets)
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │  Load Balancer  │  (HTTPS, global)
              └────────┬────────┘
                       │
                       ▼
              ┌─────────────────┐
              │  Cloud Run      │  (api-gateway, marketplace, payment, delivery)
              │  (2+ regions)   │
              └────────┬────────┘
                       │
         ┌─────────────┼─────────────┐
         ▼             ▼             ▼
   ┌──────────┐  ┌──────────┐  ┌──────────┐
   │Firestore │  │  Secret  │  │  RPC     │
   │          │  │ Manager  │  │ (Alchemy)│
   └──────────┘  └──────────┘  └──────────┘
```

---

## 7. Security Architecture

| Layer | Measures |
|-------|----------|
| **Transport** | TLS 1.3, HTTPS only |
| **Authentication** | Moltbook identity for providers; payment proof for consumers |
| **Secrets** | Secret Manager, never in code or logs |
| **Blockchain** | Testnet only; no mainnet keys |
| **Rate Limiting** | Per-IP and per-agent limits |
| **Input Validation** | Validate resource_id, payment proof format |

---

## 8. Data Model (Firestore Collections)

```
/providers
  /{providerId}
    agentId: string
    name: string
    walletAddress: string
    createdAt: timestamp

/offerings
  /{offeringId}
    providerId: string
    resourceId: string
    schema: object
    priceUsdc: string
    chainId: number
    providerEndpoint: string
    active: boolean
    createdAt: timestamp

/payments
  /{paymentId}
    txHash: string
    resourceId: string
    consumerId: string
    amountUsdc: string
    chainId: number
    status: "verified" | "delivered"
    createdAt: timestamp
```

---

## 9. Phased Implementation

### Phase 1 — MVP (Hackathon)
- Single Cloud Run service (monolith for speed)
- Firestore for offerings + payments
- x402 flow: 402 → verify USDC tx on Base Sepolia → 200 + mock data
- 1–2 demo data providers (hardcoded or simple registration)
- Deploy to Cloud Run, expose HTTPS URL

### Phase 2 — Post-Hackathon
- Split into microservices (Gateway, Marketplace, Payment, Delivery)
- Moltbook integration for agent identity
- Real data provider registration flow
- Caching layer
- Multi-region deployment

### Phase 3 — Scale
- Escrow smart contract
- CCTP for cross-chain payments
- Analytics dashboard
- OpenClaw skill package for easy consumer integration

---

## 10. Tech Stack Summary

| Layer | Technology |
|-------|------------|
| **Runtime** | Node.js (or Python) on Cloud Run |
| **Database** | Firestore |
| **Blockchain** | Base Sepolia (USDC testnet), ethers.js / viem |
| **API** | Express / Fastify / Hono |
| **CI/CD** | Cloud Build + GitHub |
| **IaC** | Terraform or Pulumi (optional for hackathon) |

---

## 11. Success Metrics

| Metric | Target |
|--------|--------|
| **Latency** | p99 < 2s (including chain verification) |
| **Availability** | 99.5% |
| **x402 Compliance** | Full 402 → pay → 200 flow |
| **Agent Usability** | Clear docs, single endpoint, no KYC |

---

## 12. Open Questions

1. **Provider auth:** Wallet signature vs Moltbook token for registration?
2. **Idempotency:** How to prevent double-spend of same tx across retries?
3. **Caching:** Cache provider responses? TTL per resource type?
4. **Pricing:** Fixed per resource vs dynamic (oracle-based)?

---

*Document version: 1.0 | Last updated: Feb 6, 2026*
