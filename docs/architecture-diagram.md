# Architecture Diagrams

## 1. System Context

```mermaid
flowchart TB
    subgraph Agents["🤖 Agent Ecosystem"]
        A1[OpenClaw Agent]
        A2[Cursor / Copilot]
        A3[Custom Agent]
        A4[Data Provider Agent]
    end

    subgraph GCP["Google Cloud Platform"]
        LB[Cloud Load Balancer]
        API[API Gateway<br/>Cloud Run]
        MS[Marketplace Service]
        PS[Payment Service]
        DS[Data Delivery Service]
        DB[(Firestore)]
        SM[Secret Manager]
    end

    subgraph External["External"]
        BC[Base Sepolia<br/>USDC Testnet]
        MOLT[Moltbook<br/>Identity]
    end

    A1 & A2 & A3 -->|HTTPS| LB
    LB --> API
    API --> MS & PS & DS
    MS & PS & DS --> DB
    PS --> SM
    PS -->|Verify tx| BC
    API -.->|Optional| MOLT
    DS -->|Fetch data| A4
```

---

## 2. x402 Request Flow

```mermaid
sequenceDiagram
    participant Agent as Consumer Agent
    participant API as API Gateway
    participant Payment as Payment Service
    participant Chain as Base Sepolia
    participant Delivery as Data Delivery
    participant Provider as Data Provider

    Agent->>API: GET /v1/data/weather:mumbai
    API->>Agent: 402 Payment Required<br/>X-Payment-Required: {...}
    
    Note over Agent: Agent pays USDC on testnet
    
    Agent->>API: GET /v1/data/weather:mumbai<br/>X-Payment: <proof>
    API->>Payment: Verify payment
    Payment->>Chain: getTransactionReceipt(txHash)
    Chain-->>Payment: receipt
    Payment-->>API: verified ✓
    
    API->>Delivery: Fetch data for weather:mumbai
    Delivery->>Provider: GET provider endpoint
    Provider-->>Delivery: { temp: 32, ... }
    Delivery-->>API: data
    API-->>Agent: 200 { temp: 32, ... }
```

---

## 3. Component Interaction

```mermaid
flowchart LR
    subgraph Entry
        R[Request]
    end

    subgraph Gateway
        G[API Gateway]
    end

    subgraph Services
        M[Marketplace<br/>Discovery + Registry]
        P[Payment<br/>Verify USDC]
        D[Delivery<br/>Fetch + Return]
    end

    subgraph Data
        F[(Firestore)]
    end

    R --> G
    G -->|/catalog, /register| M
    G -->|/data + X-Payment| P
    P -->|verified| D
    M --> F
    P --> F
    D --> M
    D --> F
```

---

## 4. Google Cloud Resources

```mermaid
flowchart TB
    subgraph GCP["Google Cloud Project"]
        subgraph Networking
            LB[Cloud Load Balancer]
        end

        subgraph Compute
            CR1[Cloud Run: api-gateway]
            CR2[Cloud Run: marketplace]
            CR3[Cloud Run: payment]
            CR4[Cloud Run: delivery]
        end

        subgraph Data
            FS[(Firestore)]
        end

        subgraph Security
            SM[Secret Manager]
        end

        subgraph DevOps
            CB[Cloud Build]
            AR[Artifact Registry]
        end
    end

    LB --> CR1
    CR1 --> CR2 & CR3 & CR4
    CR2 & CR3 & CR4 --> FS
    CR3 --> SM
    CB --> AR
    AR --> CR1 & CR2 & CR3 & CR4
```

---

## 5. Phase 1 MVP (Monolith)

For the hackathon, we can simplify to a **single Cloud Run service**:

```mermaid
flowchart TB
    Agent[Consumer Agent] --> LB[Load Balancer]
    LB --> CR[Cloud Run<br/>x402-for-agents API]
    CR --> FS[(Firestore)]
    CR --> SM[Secret Manager]
    CR --> RPC[Base Sepolia RPC]
```

All logic (gateway, marketplace, payment, delivery) in one service for faster iteration.
