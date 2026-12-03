"""API endpoint for asking estate operational questions ('Ask your estate')."""

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.estate_agent import AskEstateResponse, ask_estate_agent

router = APIRouter(prefix="/api", tags=["ask"])


def get_agent_client():
    """Dependency provider for Gemini client."""
    return get_client()


class AskRequest(BaseModel):
    """Payload for asking an operational question about the estate."""

    question: str = Field(..., min_length=1, description="Question text")
    lang: str | None = Field(
        default=None,
        description="Optional preferred response language ('si', 'ta', 'en', etc.)",
    )


@router.post(
    "/ask",
    response_model=AskEstateResponse,
    summary="Ask an operational question answered by the ADK estate agent",
)
def ask_question(
    payload: AskRequest,
    client=Depends(get_agent_client),
) -> AskEstateResponse:
    """Process an operational query through the estate agent with function calling."""
    if not payload.question.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty.",
        )

    try:
        return ask_estate_agent(
            question=payload.question,
            lang=payload.lang,
            client=client,
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Estate agent request failed: {exc}",
        ) from exc
