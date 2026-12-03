"""Google ADK Agent and tool orchestration for estate queries ('Ask your estate').

Answers operational queries about workers, leaf harvest, payroll, and cash advances.
Numbers MUST strictly come from tool results; models are instructed never to invent numbers.
"""

from typing import Any
from google import adk
from google.genai import types
from pydantic import BaseModel, Field

from app.ai.client import get_client
from app.ai.estate_tools import (
    advances_due,
    block_yield,
    payroll_summary,
    top_pluckers,
    worker_totals,
)
from app.ai.models import FAST_MODEL

AGENT_INSTRUCTION = """You are the AI estate office assistant for Pedro Valley Demo Estate.
You assist estate owners, superintendents, and clerks with real-time operational data.

CRITICAL RULES:
1. Answer in the user's language (Sinhala, Tamil, English, or Singlish/Tanglish).
2. Numbers MUST come strictly and exclusively from tool results. NEVER fabricate, calculate, or guess numbers.
3. If no tool fits or the requested information is not in the tools, state honestly that you do not know or that data is unavailable.
4. Be concise, polite, and direct.
"""

# Tool function mapping
ESTATE_TOOL_FUNCTIONS = [
    worker_totals,
    top_pluckers,
    block_yield,
    payroll_summary,
    advances_due,
]

TOOL_REGISTRY = {fn.__name__: fn for fn in ESTATE_TOOL_FUNCTIONS}

# Google ADK Agent declaration
estate_adk_agent = adk.Agent(
    name="EstateOfficeAgent",
    description="Operational assistant for Sri Lankan tea estates answering queries with ground-truth data tools.",
    model=FAST_MODEL,
    instruction=AGENT_INSTRUCTION,
    tools=ESTATE_TOOL_FUNCTIONS,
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
) -> AskEstateResponse:
    """Process an operational query through the estate agent with function calling."""
    if not question or not question.strip():
        return AskEstateResponse(
            answer="Please ask a question about your estate.",
            tool_calls=[],
        )

    if client is None:
        client = get_client()

    lang_instruction = ""
    if lang:
        lang_instruction = f"Preferred response language: {lang}."

    prompt = f"{question.strip()}\n{lang_instruction}".strip()

    config = types.GenerateContentConfig(
        system_instruction=AGENT_INSTRUCTION,
        tools=ESTATE_TOOL_FUNCTIONS,
        temperature=0.1,
    )

    # Use chat session for automatic function calling (AFC)
    try:
        chat = client.chats.create(
            model=FAST_MODEL,
            config=config,
        )
        response = chat.send_message(prompt)

        # Extract tool calls from chat history for audit transparency
        tool_records: list[ToolCallRecord] = []
        function_calls_by_name: dict[str, dict[str, Any]] = {}

        history = chat.get_history()
        for msg in history:
            for part in msg.parts:
                if part.function_call:
                    name = part.function_call.name
                    args = (
                        part.function_call.args
                        if isinstance(part.function_call.args, dict)
                        else dict(part.function_call.args or {})
                    )
                    function_calls_by_name[name] = args

                if part.function_response:
                    name = part.function_response.name
                    resp_dict = part.function_response.response
                    result = resp_dict.get("result", resp_dict) if isinstance(resp_dict, dict) else resp_dict
                    args = function_calls_by_name.get(name, {})
                    tool_records.append(
                        ToolCallRecord(
                            name=name,
                            args=args,
                            result=result,
                        )
                    )

        answer_text = response.text.strip() if response.text else "I retrieved the requested data."
        return AskEstateResponse(answer=answer_text, tool_calls=tool_records)

    except Exception:
        # Fallback to direct generate_content if chat interface is not available (e.g. in basic mocks)
        response = client.models.generate_content(
            model=FAST_MODEL,
            contents=[prompt],
            config=config,
        )
        answer_text = response.text.strip() if response.text else "I don't have enough data to answer that question."
        return AskEstateResponse(answer=answer_text, tool_calls=[])
