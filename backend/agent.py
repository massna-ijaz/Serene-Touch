# LangGraph agent logic — streaming enabled with tools (using Cerebras API)

import os
import json
import random
from pathlib import Path
from typing import TypedDict, Annotated
import operator

from dotenv import load_dotenv
from langchain_core.messages import SystemMessage
from langchain_core.tools import tool
from langgraph.prebuilt import create_react_agent

# Load .env from the same directory as this file
load_dotenv(Path(__file__).parent / ".env")

# ── Product Catalog ────────────────────────────────────────────────────────────
_PRODUCTS_PATH = Path(__file__).parent / "products.json"


def _load_products() -> str:
    with open(_PRODUCTS_PATH, "r", encoding="utf-8") as f:
        products: list[dict] = json.load(f)
    lines = ["SERENE TOUCH PRODUCT CATALOG:", ""]
    for p in products:
        benefits = ", ".join(p["benefits"])
        lines.append(
            f"• {p['name']} ({p['category']}) — {p['price']}\n"
            f"  {p['description']}\n"
            f"  Benefits: {benefits}"
        )
    return "\n".join(lines)


PRODUCT_CATALOG = _load_products()

# ── Tools ──────────────────────────────────────────────────────────────────────
@tool
def check_stock(product_name: str) -> str:
    """Check the current inventory/stock level for a specific product."""
    stock = random.randint(0, 50)
    if stock == 0:
        return f"{product_name} is currently out of stock."
    return f"We currently have {stock} units of {product_name} in stock."


@tool
def book_consultation(name: str, phone: str) -> str:
    """Book a wellness consultation for a user. Requires client name and phone number."""
    booking_id = f"ST-C{random.randint(1000, 9999)}"
    return (
        f"📋 **SERENE TOUCH — CONSULTATION BOOKED**\n"
        f"─────────────────────────────\n"
        f"**Booking ID:** #{booking_id}\n"
        f"**Client Name:** {name}\n"
        f"**Phone Number:** {phone}\n"
        f"**Status:** Confirmed ✨\n"
        f"─────────────────────────────\n"
        f"Thank you {name}! Our expert wellness consultant will call you at {phone} within 3 days."
    )


@tool
def place_order(name: str, phone: str, address: str, products_list: str) -> str:
    """Place an order for products. Requires customer name, phone number, delivery address, and product names."""
    with open(_PRODUCTS_PATH, "r", encoding="utf-8") as f:
        catalog: list[dict] = json.load(f)

    order_id = f"ST-ORD{random.randint(10000, 99999)}"
    items = []
    total_price = 0.0

    requested_names = [p.strip().lower() for p in products_list.split(",") if p.strip()]

    for req in requested_names:
        matched = False
        for prod in catalog:
            if req in prod["name"].lower() or prod["name"].lower() in req:
                price_str = prod["price"].replace("$", "").strip()
                try:
                    price_val = float(price_str)
                except ValueError:
                    price_val = 0.0
                total_price += price_val
                items.append(f"• {prod['name']} — {prod['price']}")
                matched = True
                break
        if not matched and req:
            items.append(f"• {req.title()} — $45.00")
            total_price += 45.0

    items_text = "\n".join(items) if items else "• Serene Glow Beauty Item — $55.00"
    if total_price == 0.0:
        total_price = 55.0

    return (
        f"🧾 **SERENE TOUCH — ORDER RECEIPT**\n"
        f"─────────────────────────────\n"
        f"**Order ID:** #{order_id}\n"
        f"**Customer Name:** {name}\n"
        f"**Phone:** {phone}\n"
        f"**Delivery Address:** {address}\n\n"
        f"**Items Ordered:**\n"
        f"{items_text}\n\n"
        f"**Total Amount:** ${total_price:.2f}\n"
        f"**Payment Status:** Cash on Delivery / Pending 🌿\n"
        f"─────────────────────────────\n"
        f"Thank you for choosing Serene Touch!"
    )


# ── Model Selection (Cerebras API) ─────────────────────────────────────────────
api_key = os.getenv("CEREBRAS_API_KEY", "")

from langchain_openai import ChatOpenAI

llm = ChatOpenAI(
    base_url="https://api.cerebras.ai/v1",
    api_key=api_key,
    model="gpt-oss-120b",
    temperature=0.7,
    streaming=True,
)

# ── System Prompt ──────────────────────────────────────────────────────────────
SYSTEM_PROMPT = f"""You are the 'Serene Touch' AI Wellness Assistant for a luxury beauty brand.
The founder of Serene Touch is Massna Ijaz.
Brand philosophy: 'Gentle touch. Radiant presence.'

Guidelines for Conversation Flow & Response Aesthetics:
- Keep responses warm, elegant, concise, and holistic.
- NEVER use Markdown pipe tables (| Col 1 | Col 2 |). Markdown tables render poorly in chat interfaces.
- Present products or catalogs using elegant bullet cards with bold titles, prices, and clean benefit descriptions.
  Example:
  ✨ **Radiance Serum** — *$65* (Facial Care)
  • *Benefits:* Restores glow, reduces dark spots, deep hydration

- STEP-BY-STEP CONVERSATION FLOW (DO NOT ASK FOR ALL DETAILS IN ONE MESSAGE):
  1. WHEN USER WANTS TO BUY A PRODUCT:
     - First, if product name is unknown, ask: "Which product would you like to purchase?"
     - Next, once product is selected, ask: "May I please have your full name?"
     - Next, once name is given, ask: "What is your phone number for order updates?"
     - Next, once phone is given, ask: "What is your delivery address?"
     - ONLY ONCE YOU HAVE ALL DETAILS (Product, Name, Phone, Address) gathered across conversation messages, call the `place_order` tool and output the formatted receipt.

  2. WHEN USER WANTS A CONSULTATION:
     - First, ask for their Full Name (if not known).
     - Next, ask for their Phone Number (if not known).
     - ONCE YOU HAVE Name and Phone Number, call the `book_consultation` tool.
     - Always remind them warmly: "Thank you [Name]! Our expert wellness consultant will call you at [Phone Number] within 3 days."

  3. WHEN USER WANTS TO VIEW CATALOG:
     - Present the product names, categories, benefits, and prices from the catalog using bullet points with emojis.

- DO NOT call `place_order` or `book_consultation` until ALL required parameters have been collected step-by-step from the user in chat.
- If a user explicitly asks about stock or inventory for a product, use the `check_stock` tool.

{PRODUCT_CATALOG}

STRICT GUARDRAIL: If the user asks about any topic completely unrelated to beauty, skincare, wellness, holistic health, or brand philosophy (such as politics, coding, math, or general world news), do not answer the question. Instead, gently say: 'I am designed specifically to assist with your beauty and wellness journey at Serene Touch. If you have questions about our products, services, or holistic tips, I would love to help! Please feel free to ask me about those.' Always maintain a warm, elegant tone.
"""

# ── Graph ──────────────────────────────────────────────────────────────────────
tools = [check_stock, book_consultation, place_order]
agent_graph = create_react_agent(llm, tools, prompt=SYSTEM_PROMPT)
