import asyncio
from typing import AsyncGenerator

from azure.ai.projects import AIProjectClient
from azure.identity import DefaultAzureCredential

from config import AGENTS, AZURE_FOUNDRY_ENDPOINT

_client = None


def get_client() -> AIProjectClient:
    global _client
    if _client is None:
        _client = AIProjectClient(
            endpoint=AZURE_FOUNDRY_ENDPOINT,
            credential=DefaultAzureCredential(),
        )
    return _client


async def call_agent(agent_id: str, message: str) -> str:
    """Call a single Foundry agent and return its response."""
    agent_config = AGENTS.get(agent_id)
    if not agent_config:
        raise ValueError(f"Unknown agent: {agent_id}")

    client = get_client()
    openai_client = client.get_openai_client()

    loop = asyncio.get_running_loop()
    response = await loop.run_in_executor(
        None,
        lambda: openai_client.responses.create(
            input=[{"role": "user", "content": message}],
            extra_body={
                "agent_reference": {
                    "name": agent_config["name"],
                    "version": agent_config["version"],
                    "type": "agent_reference",
                }
            },
        ),
    )
    return response.output_text


async def run_pipeline(message: str) -> AsyncGenerator[dict, None]:
    """Run all 3 agents in sequence, yielding progress events."""
    pipeline_order = ["advisor", "vm-selection", "ticket"]
    context = message

    for agent_id in pipeline_order:
        agent_config = AGENTS[agent_id]
        yield {
            "event": "step_start",
            "agent": agent_id,
            "display_name": agent_config["display_name"],
        }

        try:
            response = await call_agent(agent_id, context)
            yield {"event": "step_complete", "agent": agent_id, "response": response}
            context = (
                f"Previous agent ({agent_config['display_name']}) said:\n{response}\n\n"
                f"Original request: {message}"
            )
        except Exception as e:
            yield {"event": "step_error", "agent": agent_id, "error": str(e)}
            break

    yield {"event": "pipeline_complete"}
