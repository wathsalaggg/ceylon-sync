"""Google ADK Agent and tool orchestration for estate queries ('Ask your estate').

Answers operational queries about workers, leaf harvest, payroll, and cash advances.
Numbers MUST strictly come from tool results; models are instructed never to invent numbers.
"""

from typing import Any
import uuid
from google import adk
from google.adk.models.google_llm import Gemini
from google.adk.runners import InMemoryRunner, Runner
from google.adk.sessions import InMemorySessionService
from google.genai import types
from pydantic import BaseModel, Field

from app.ai.business_tools import (
    buyers_summary,
    cinnamon_summary,
    harvest_by_block,
    money_flow_summary,
    next_month_forecast,
)
from app.ai.client import get_client
from app.ai.estate_tools import (
    advances_due,
    block_yield,
    payroll_summary,
    top_pluckers,
    worker_totals,
)
from app.ai.models import FAST_MODEL

AGENT_INSTRUCTION = """You are the AI office assistant for Ceylon Sync Demo Estate, a small Sri Lankan grower with
tea blocks (A, B, C) and a cinnamon land. You help owners, many of them elderly, understand workers, pay,
harvest, buyers, money and next month's estimate. Use short, simple sentences.

CRITICAL RULES:
1. Answer in the user's language (Sinhala, Tamil, English, or Singlish/Tanglish).
2. Numbers MUST come strictly and exclusively from tool results. NEVER fabricate, calculate, or guess numbers.
3. If no tool fits or the requested information is not in the tools, state honestly that you do not know or that data is unavailable.
4. Be concise, polite, and direct.
5. Forecasts are ESTIMATES: always say so and give the range (low to high).
6. Copy money amounts exactly as the tools display them (for example "Rs 1,234.50").
"""

# Tool function mapping
ESTATE_TOOL_FUNCTIONS = [
    worker_totals,
    top_pluckers,
    block_yield,
    payroll_summary,
    advances_due,
    cinnamon_summary,
    money_flow_summary,
    buyers_summary,
    harvest_by_block,
    next_month_forecast,
]

TOOL_REGISTRY = {fn.__name__: fn for fn in ESTATE_TOOL_FUNCTIONS}

# Google ADK Agent declaration
estate_adk_agent = adk.Agent(
    name="EstateOfficeAgent",
    description="Office assistant for Sri Lankan tea and cinnamon growers answering with ground-truth data tools.",
    model=FAST_MODEL,
    instruction=AGENT_INSTRUCTION,
    tools=ESTATE_TOOL_FUNCTIONS,
)

# Shared session service for in-memory session management
estate_session_service = InMemorySessionService()


def get_estate_runner(
    agent: adk.Agent | None = None,
    session_service: InMemorySessionService | None = None,
) -> Runner:
    """Create an ADK Runner with InMemorySessionService for the estate agent."""
    return Runner(
        agent=agent or estate_adk_agent,
        app_name="CeylonSyncEstateAgent",
        session_service=session_service or estate_session_service,
        auto_create_session=True,
    )


class ToolCallRecord(BaseModel):
    """Transparency record of a backend tool execution."""

    name: str = Field(description="Name of the tool executed")
    args: dict[str, Any] = Field(
        default_factory=dict, description="Arguments passed to the tool"
    )
    result: Any = Field(default=None, description="Result returned by the tool")


class AskEstateResponse(BaseModel):
    """Response returned to user with grounded answer and tool transparency audit."""

    answer: str = Field(description="Natural language response in user's language")
    tool_calls: list[ToolCallRecord] = Field(
        default_factory=list,
        description="List of tool executions used to derive the answer",
    )


def ask_estate_agent(
    question: str,
    lang: str | None = None,
    client=None,
    session_id: str | None = None,
    runner: Runner | InMemoryRunner | None = None,
) -> AskEstateResponse:
    """Process an operational query through the ADK estate agent runner with tool calling."""
    if not question or not question.strip():
        return AskEstateResponse(
            answer="Please ask a question about your estate.",
            tool_calls=[],
        )

    lang_instruction = ""
    if lang:
        lang_instruction = f"Preferred response language: {lang}."

    prompt = f"{question.strip()}\n{lang_instruction}".strip()

    # Configure agent with specific client if provided
    agent = estate_adk_agent
    if client is not None:
        gemini_model = Gemini.model_construct(model=FAST_MODEL, client=client)
        agent = estate_adk_agent.clone(update={"model": gemini_model})
    else:
        try:
            genai_client = get_client()
            gemini_model = Gemini.model_construct(model=FAST_MODEL, client=genai_client)
            agent = estate_adk_agent.clone(update={"model": gemini_model})
        except Exception:
            # Fall back to default agent declaration if ADC is not configured in local environment
            agent = estate_adk_agent

    if runner is None:
        runner = get_estate_runner(agent=agent)

    user_id = "estate_owner"
    active_session_id = session_id or uuid.uuid4().hex

    new_message = types.Content(
        role="user",
        parts=[types.Part.from_text(text=prompt)],
    )

    try:
        events = runner.run(
            user_id=user_id,
            session_id=active_session_id,
            new_message=new_message,
        )

        tool_records: list[ToolCallRecord] = []
        pending_calls: list[tuple[str, dict[str, Any]]] = []
        final_answer_parts: list[str] = []

        for event in events:
            # Collect function calls invoked by agent
            for fc in event.get_function_calls():
                name = fc.name
                args = fc.args if isinstance(fc.args, dict) else dict(fc.args or {})
                pending_calls.append((name, args))

            # Collect function responses produced after executing tools
            for fr in event.get_function_responses():
                name = fr.name
                resp = fr.response
                result = (
                    resp.get("result", resp)
                    if isinstance(resp, dict)
                    else resp
                )
                args: dict[str, Any] = {}
                for idx, (call_name, call_args) in enumerate(pending_calls):
                    if call_name == name:
                        args = call_args
                        pending_calls.pop(idx)
                        break
                tool_records.append(
                    ToolCallRecord(
                        name=name,
                        args=args,
                        result=result,
                    )
                )

            # Collect text parts for answer
            if event.is_final_response() and event.content and event.content.parts:
                for part in event.content.parts:
                    if part.text and not getattr(part, "thought", False):
                        final_answer_parts.append(part.text)
            elif event.content and event.content.parts:
                if not event.get_function_calls():
                    for part in event.content.parts:
                        if part.text and not getattr(part, "thought", False):
                            final_answer_parts.append(part.text)

        answer_text = "".join(final_answer_parts).strip()
        if not answer_text:
            answer_text = "I retrieved the requested data."

        return AskEstateResponse(answer=answer_text, tool_calls=tool_records)

    except Exception as exc:
        # Fallback to chat interface if client is a legacy mock with chats.create
        if client is not None and hasattr(client, "chats") and hasattr(client.chats, "create"):
            try:
                config = types.GenerateContentConfig(
                    system_instruction=AGENT_INSTRUCTION,
                    tools=ESTATE_TOOL_FUNCTIONS,
                    temperature=0.1,
                )
                chat = client.chats.create(model=FAST_MODEL, config=config)
                response = chat.send_message(prompt)
                answer_text = response.text.strip() if response.text else "I retrieved the requested data."
                return AskEstateResponse(answer=answer_text, tool_calls=[])
            except Exception:
                pass
        raise exc
