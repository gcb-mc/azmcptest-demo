import os
from dotenv import load_dotenv

load_dotenv()

AZURE_FOUNDRY_ENDPOINT = os.environ.get(
    "AZURE_FOUNDRY_ENDPOINT",
    "https://foundry-azmcptest.services.ai.azure.com/api/projects/proj-default",
)

AGENTS = {
    "advisor": {
        "name": "azure-helper3",
        "version": "66",
        "display_name": "Azure Advisor",
        "description": "Surfaces Azure Advisor recommendations and Monitor alerts",
    },
    "vm-selection": {
        "name": "agent-vmtranslateto1",
        "version": "6",
        "display_name": "VM Selection",
        "description": "Recommends optimal VM SKUs based on workload requirements",
    },
    "ticket": {
        "name": "serviceticketcreation",
        "version": "3",
        "display_name": "Service Ticket",
        "description": "Creates ServiceNow incident tickets from recommendations",
    },
}
