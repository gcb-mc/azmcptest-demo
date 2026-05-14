"""Call the Azure Advisor agent in Azure AI Foundry."""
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
    input=[{"role": "user", "content": "What Azure Advisor recommendations do I have?"}],
    extra_body={"agent_reference": {"name": "azure-helper3", "version": "62", "type": "agent_reference"}},
)

print(f"Response: {response.output_text}")
