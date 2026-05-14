from typing import Literal, Optional

from pydantic import BaseModel


class ChatRequest(BaseModel):
    agent: str
    message: str


class ChatResponse(BaseModel):
    agent: str
    response: str
    timestamp: str


class AgentInfo(BaseModel):
    id: str
    name: str
    display_name: str
    description: str


class PipelineStep(BaseModel):
    agent: str
    status: Literal["pending", "running", "complete", "error"]
    response: Optional[str] = None
