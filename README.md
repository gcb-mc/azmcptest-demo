# Azure MCP Multi-Agent Demo

A full-stack demo showcasing Azure AI Foundry's multi-agent pipeline with a FastAPI backend, React + Vite frontend, and Bicep infrastructure-as-code for deploying all required Azure resources.

## What It Does

This demo calls 3 live Azure AI Foundry agents through a polished multi-panel chat UI:

| Agent | Purpose |
|-------|---------|
| **Azure Advisor** | Surfaces Azure Advisor recommendations and Monitor alerts |
| **VM Selection** | Recommends optimal VM SKUs based on workload requirements |
| **Service Ticket** | Creates ServiceNow incident tickets from recommendations |

You can call agents individually or run the full pipeline (Advisor → VM Selection → Ticket) with real-time streaming progress.

## Architecture

```
┌─────────────────┐      ┌──────────────────┐      ┌────────────────────────┐
│  React + Vite   │─────▶│  FastAPI Backend  │─────▶│  Azure AI Foundry      │
│  localhost:5173  │ API  │  localhost:8000   │ SDK  │  (3 live agents)       │
└─────────────────┘      └──────────────────┘      └────────────────────────┘
                                                              │
                                                    ┌─────────▼──────────┐
                                                    │  Azure MCP Server  │
                                                    │  (Container App)   │
                                                    │  storage/advisor/  │
                                                    │  compute/monitor   │
                                                    └─────────┬──────────┘
                                                              │ Managed Identity
                                                    ┌─────────▼──────────┐
                                                    │  Azure Resources   │
                                                    │  Storage, VMs,     │
                                                    │  Advisor, Monitor  │
                                                    └────────────────────┘
```

## What Gets Deployed (Bicep)

The `infra/` directory contains Bicep templates that deploy:

| Resource | Description |
|----------|-------------|
| **AI Foundry** | AI Services account + project for hosting agents |
| **Container App** | Runs Azure MCP Server (`mcr.microsoft.com/azure-sdk/azure-mcp:latest`) with storage, advisor, compute, monitor namespaces |
| **Container Apps Environment** | Public hosting environment with HTTP autoscaling |
| **Storage Account** | Target for MCP storage tools |
| **Entra App Registration** | OAuth 2.0 auth with `Mcp.Tools.ReadWrite.All` app role |
| **Log Analytics Workspace** | Monitoring and diagnostics |
| **Application Insights** | Telemetry collection |
| **RBAC Assignments** | Reader, Storage Blob Data Reader, Monitoring Reader, Log Analytics Reader for Container App MI |

## Prerequisites

- **Azure subscription** with Owner or User Access Administrator permissions
- [Azure Developer CLI (azd)](https://learn.microsoft.com/azure/developer/azure-developer-cli/install-azd)
- [Azure CLI](https://learn.microsoft.com/cli/azure/install-azure-cli) (`az login`)
- **Python 3.11+** with `pip`
- **Node.js 18+** with `npm`

## Deploy Infrastructure

```bash
# Initialize azd environment
azd init

# Set required variables
azd env set AZURE_LOCATION eastus2
azd env set STORAGE_ACCOUNT_NAME <your-storage-account>
azd env set FOUNDRY_ACCOUNT_NAME <your-foundry-account>

# Deploy everything
azd up
```

## Run Locally

### 1. Backend

```powershell
cd backend
pip install -r requirements.txt
python -m uvicorn main:app --host 127.0.0.1 --port 8000
```

### 2. Frontend

```powershell
cd frontend
npm install
npm run dev
```

Open **http://localhost:5173** in your browser.

### Docker Compose (Alternative)

```bash
docker compose up
```

Access the frontend at `http://localhost:3000`.

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/api/health` | Check Foundry endpoint connectivity |
| GET | `/api/agents` | List available agents |
| POST | `/api/chat` | Call a single agent (`{agent, message}`) |
| GET | `/api/chat/stream?message=...` | Run full pipeline with SSE streaming |

## Project Structure

```
├── azure.yaml                    # azd project definition
├── docker-compose.yml            # Local Docker dev setup
├── infra/
│   ├── bicepconfig.json          # Enables Microsoft Graph Bicep extension
│   ├── main.bicep                # Main orchestrator template
│   ├── main.parameters.json      # Parameter values (azd env vars)
│   └── modules/
│       ├── ai-foundry.bicep      # AI Services + project
│       ├── aca-mcp-server.bicep  # Container App + environment
│       ├── entra-app.bicep       # Entra ID app registration
│       ├── monitoring.bicep      # LAW + App Insights
│       ├── role-assignments.bicep # All RBAC assignments
│       └── storage.bicep         # Storage account
├── backend/
│   ├── main.py                   # FastAPI app
│   ├── agents.py                 # Foundry agent calling logic
│   ├── config.py                 # Environment configuration
│   ├── models.py                 # Pydantic models
│   ├── Dockerfile                # Container image
│   └── requirements.txt
├── frontend/
│   ├── src/
│   │   ├── App.tsx               # Three-panel layout
│   │   ├── components/           # UI components
│   │   └── hooks/useChat.ts      # Chat state + SSE
│   ├── Dockerfile                # Multi-stage build
│   └── nginx.conf                # API proxy config
├── agents/                       # Standalone agent test scripts
│   ├── advisor_agent.py
│   ├── selection_agent.py
│   └── ticket_agent.py
└── .github/workflows/deploy.yml  # CI/CD with azd
```

## Environment Variables

Copy `backend/.env.example` to `backend/.env` to override defaults:

```
AZURE_FOUNDRY_ENDPOINT=https://foundry-azmcptest.services.ai.azure.com/api/projects/proj-default
```

## Demo Walkthrough

1. Start both backend and frontend
2. Select **Azure Advisor** and ask: *"What recommendations do you have for my subscription?"*
3. Switch to **VM Selection** and ask: *"What VM SKU should I use for a web server with 4 vCPUs?"*
4. Click **Run Full Pipeline** with: *"Review our production VMs, recommend sizing changes, and create a ticket"*
5. Watch the pipeline indicator show progress through all 3 agents in real-time

## CI/CD

The `.github/workflows/deploy.yml` deploys via `azd` using federated credentials. Configure these GitHub Actions variables:

- `AZURE_CLIENT_ID` — Service principal app ID
- `AZURE_TENANT_ID` — Entra tenant ID
- `AZURE_SUBSCRIPTION_ID` — Target subscription
- `AZURE_ENV_NAME` — azd environment name
- `AZURE_LOCATION` — Azure region

## Troubleshooting

| Issue | Fix |
|-------|-----|
| `ModuleNotFoundError` | Use `python -m uvicorn` instead of bare `uvicorn` (Python version mismatch) |
| Health endpoint returns 503 | Check VPN/corpnet connection to Foundry endpoint |
| Frontend shows "Request failed" | Ensure backend is running on port 8000 |
| Agent returns 502 | MCP server Container App may be down — check `az containerapp revision list` |
| `DefaultAzureCredential` error | Run `az login` and ensure your account has access to the Foundry project |
| MCP initialization timeout | Verify Container App is Running and Foundry project MI has the Entra app role |

## Clean Up

```bash
azd down
```
