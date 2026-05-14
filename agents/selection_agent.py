"""Call the VM Selection agent in Azure AI Foundry."""
from azure.identity import DefaultAzureCredential
from azure.ai.projects import AIProjectClient
import os

endpoint = os.environ.get(
    "AZURE_FOUNDRY_ENDPOINT",
    "https://foundry-azmcptest.services.ai.azure.com/api/projects/proj-default",
)

project_client = AIProjectClient(endpoint=endpoint, credential=DefaultAzureCredential())
openai_client = project_client.get_openai_client()

response = openai_client.responses.create(
    input=[{"role": "user", "content": "What VM SKU should I use for a web server?"}],
    extra_body={"agent_reference": {"name": "agent-vmtranslateto1", "version": "6", "type": "agent_reference"}},
)

print(f"Response: {response.output_text}")
