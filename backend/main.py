import json
from datetime import datetime, timezone
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen

from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from sse_starlette.sse import EventSourceResponse

from agents import call_agent, get_client, run_pipeline
from config import AGENTS, AZURE_FOUNDRY_ENDPOINT
from models import AgentInfo, ChatRequest, ChatResponse

app = FastAPI(title="Azure MCP Demo Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/api/health")
async def health() -> dict:
    try:
        get_client()
        request = Request(AZURE_FOUNDRY_ENDPOINT, method="GET")
        with urlopen(request, timeout=5) as response:
            status_code = response.status
        return {
            "status": "ok",
            "endpoint": AZURE_FOUNDRY_ENDPOINT,
            "reachable": True,
            "status_code": status_code,
        }
    except HTTPError as exc:
        return {
            "status": "ok",
            "endpoint": AZURE_FOUNDRY_ENDPOINT,
            "reachable": True,
            "status_code": exc.code,
        }
    except (URLError, ValueError, Exception) as exc:
        raise HTTPException(
            status_code=503,
            detail={
                "status": "error",
                "endpoint": AZURE_FOUNDRY_ENDPOINT,
                "reachable": False,
                "message": str(exc),
            },
        ) from exc


@app.get("/api/agents", response_model=list[AgentInfo])
async def list_agents() -> list[AgentInfo]:
    return [
        AgentInfo(
            id=agent_id,
            name=config["name"],
            display_name=config["display_name"],
            description=config["description"],
        )
        for agent_id, config in AGENTS.items()
    ]


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    if request.agent not in AGENTS:
        raise HTTPException(status_code=404, detail=f"Unknown agent: {request.agent}")

    try:
        response_text = await call_agent(request.agent, request.message)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Agent call failed: {exc}") from exc

    return ChatResponse(
        agent=request.agent,
        response=response_text,
        timestamp=datetime.now(timezone.utc).isoformat(),
    )


@app.get("/api/chat/stream")
async def chat_stream(message: str = Query(..., min_length=1)) -> EventSourceResponse:
    async def event_generator():
        try:
            async for event in run_pipeline(message):
                event_name = event.get("event", "message")
                data = {k: v for k, v in event.items() if k != "event"}
                yield {"event": event_name, "data": json.dumps(data)}
        except Exception as exc:
            yield {
                "event": "pipeline_error",
                "data": json.dumps({"error": str(exc)}),
            }

    return EventSourceResponse(event_generator())
