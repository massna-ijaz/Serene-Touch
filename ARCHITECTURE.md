# 🏗️ Serene Touch — System Architecture & LangGraph Flow

This document details the architectural design, LangGraph state machine workflow, and data flow of **Serene Touch**.

---

## 📐 System Overview

Serene Touch uses a decoupled full-stack architecture combining a React SPA frontend and a FastAPI backend with a LangGraph state agent.

```mermaid
graph TD
    Client[React SPA Frontend] -->|SSE Stream /chat| FastAPI[FastAPI Backend / Vercel Serverless]
    FastAPI -->|Invoke State Graph| LangGraph[LangGraph ReAct Agent]
    LangGraph -->|LLM Inference| Cerebras[Cerebras API - gpt-oss-120b]
    LangGraph -->|Tool Calling| Tools[Agent Tools]
    Tools -->|Stock Lookup| Catalog[products.json]
    Tools -->|Order Receipt| OrderEngine[Order Receipt Engine]
    Tools -->|Consultation Pass| ConsultEngine[Consultation Engine]
    FastAPI -->|Streaming Response| Client
```

---

## 🔄 LangGraph State Machine Architecture

The AI Agent is constructed using `langgraph.prebuilt.create_react_agent` with dynamic tool routing nodes.

### Graph Flow Diagram

```mermaid
stateDiagram-v2
    [*] --> AgentNode
    
    state AgentNode {
        LLMDecision: Decide Action (Tool vs Direct Answer)
    }

    AgentNode --> CheckStockTool: User asks about stock
    AgentNode --> PlaceOrderTool: User provides Name, Phone, Address, Products
    AgentNode --> BookConsultationTool: User requests consultation + Name & Phone
    AgentNode --> GuardrailResponse: Out of domain question
    AgentNode --> DirectAnswer: General beauty query / Step-by-step follow-up

    CheckStockTool --> AgentNode: Return Inventory Level
    PlaceOrderTool --> AgentNode: Return Formatted Order Receipt
    BookConsultationTool --> AgentNode: Return Consultation Booking Pass

    GuardrailResponse --> [*]
    DirectAnswer --> [*]
```

---

## 🛠️ Tool Specifications

### 1. `check_stock(product_name: str) -> str`
- **Purpose**: Checks inventory levels for catalog items.
- **Trigger**: Explicit inventory or stock query.

### 2. `place_order(name: str, phone: str, address: str, products_list: str) -> str`
- **Purpose**: Validates products against `products.json`, computes total cost, generates an Order ID (`#ST-ORDXXXXX`), and formats an itemized receipt.
- **Trigger**: Executed ONLY after name, phone number, delivery address, and products are collected step-by-step.

### 3. `book_consultation(name: str, phone: str) -> str`
- **Purpose**: Generates a booking pass (`#ST-CXXXX`) and confirms a callback within 3 days.
- **Trigger**: Executed ONLY after name and phone number are gathered.

---

## 🌊 Streaming Communication Protocol

The FastAPI server exposes `/chat` using Server-Sent Events (SSE) via `StreamingResponse`:

1. **Client POST Request**: Sends `{ message, session_id }`.
2. **Tool Execution Indicator**: Streams `*[System: using tool <tool_name>...]*` if a tool node executes.
3. **Token Stream**: Streams chunks of generated text in realtime JSON format: `{"token": "...", "session_id": "..."}`.
4. **Completion Sentinel**: Ends with `{"token": "[DONE]", "session_id": "..."}`.

---

## 🌐 Serverless Deployment Topology (Vercel)

- **Frontend Routes (`/`, assets)**: Built by Vite into `dist/` and served via Vercel Edge CDN.
- **Backend Routes (`/chat`, `/clear`, `/api/*`)**: Rewritten by `vercel.json` to Python Serverless Function entry point `api/index.py`.
- **Environment Variables**: `GROQ_API_KEY` injected into Vercel runtime environment.
