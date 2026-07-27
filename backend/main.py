# FastAPI main entry point — streaming responses with LangGraph tools

import json
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from agent import agent_graph
from state_manager import get_history, add_message
from langchain_core.messages import HumanMessage, AIMessage

# ── App ────────────────────────────────────────────────────────────────────────
app = FastAPI(title="Serene Touch API")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ── Schemas ────────────────────────────────────────────────────────────────────
class ChatRequest(BaseModel):
    message: str
    session_id: str = "default"


class ChatResponse(BaseModel):
    response: str
    session_id: str


# ── Streaming generator ────────────────────────────────────────────────────────
async def stream_response(message: str, session_id: str):
    """SSE generator: streams tokens and saves full response to history at end."""
    # Build LangChain message history
    history = get_history(session_id)
    lc_messages = []
    for msg in history:
        if msg["role"] == "user":
            lc_messages.append(HumanMessage(content=msg["content"]))
        elif msg["role"] == "assistant":
            lc_messages.append(AIMessage(content=msg["content"]))

    # Add the new user message
    lc_messages.append(HumanMessage(content=message))

    # Persist user message immediately
    add_message(session_id, "user", message)

    # Stream tokens
    full_answer = ""
    clean_assistant_response = ""
    try:
        # Use astream_events from langgraph
        async for event in agent_graph.astream_events({"messages": lc_messages}, version="v2"):
            kind = event["event"]
            
            # Extract standard text chunks
            if kind == "on_chat_model_stream":
                chunk = event["data"]["chunk"]
                if chunk.content and isinstance(chunk.content, str):
                    token = chunk.content
                    full_answer += token
                    clean_assistant_response += token
                    payload = json.dumps({"token": token, "session_id": session_id})
                    yield f"data: {payload}\n\n"
                    
            # Optionally signal tool usage to the UI
            elif kind == "on_tool_start":
                tool_name = event["name"]
                tool_msg = f"\n*[System: using tool {tool_name}...]*\n"
                full_answer += tool_msg
                payload = json.dumps({"token": tool_msg, "session_id": session_id})
                yield f"data: {payload}\n\n"
                
    finally:
        # Persist the clean assistant response after streaming ends
        if clean_assistant_response.strip():
            add_message(session_id, "assistant", clean_assistant_response.strip())
        # Send a [DONE] sentinel so the client knows the stream ended
        yield f"data: {json.dumps({'token': '[DONE]', 'session_id': session_id})}\n\n"


# ── Routes ─────────────────────────────────────────────────────────────────────
@app.get("/api/health")
def health():
    return {"status": "Serene Touch API is running ✨"}


class ClearRequest(BaseModel):
    session_id: str = "default"


@app.post("/clear")
async def clear_chat(request: ClearRequest):
    from state_manager import clear_history
    clear_history(request.session_id)
    return {"status": "cleared", "session_id": request.session_id}


@app.post("/chat")
async def chat(request: ChatRequest):
    return StreamingResponse(
        stream_response(request.message, request.session_id),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "X-Accel-Buffering": "no",
        },
    )
