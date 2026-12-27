# Serene Touch: AI Shopping Assistant for a Beauty Store

Serene Touch is a demo beauty and wellness store with an AI assistant. In one chat you can ask about the products, check stock, place a sample order or book a sample consultation. It is built with React, FastAPI and a LangGraph agent.

**Live demo:** https://serene-touch-rouge.vercel.app

![Serene Touch home page with the words Gentle touch, Radiant presence above a glowing planet](public/og.jpg)

This is a demo, so stock numbers are random and orders and bookings are not saved. Please don't enter a real address or phone number.

## Features

- Chat assistant for skincare and wellness questions that politely declines other topics
- Orders taken in conversation, one detail at a time: product, name, phone, then address
- Receipt with an order number and the total
- Consultation booking with a booking number
- Answers that appear word by word as the model writes them
- Several chats in the sidebar, with rename and delete
- Dark landing page with a video hero and a parallax quote

## How the agent works

1. The React page sends the message and a session id to `/chat`.
2. FastAPI adds the earlier messages of that session and starts the LangGraph ReAct agent.
3. The agent answers from the product catalog or calls one of its tools.
4. The reply streams back to the page as server-sent events.

| Tool | What it does |
|---|---|
| `check_stock` | Gives a sample stock count for a product |
| `place_order` | Adds up the prices and writes a receipt |
| `book_consultation` | Confirms a sample callback within 3 days |

[ARCHITECTURE.md](ARCHITECTURE.md) has the diagrams and the streaming format.

## Sample products

| Product | Category | Price |
|---|---|---|
| Radiance Serum | Facial care | $65 |
| Calm Balm | Body care | $45 |
| Glow Oil | Body care | $55 |
| Hydra Mist | Facial care | $35 |
| Restore Night Cream | Facial care | $85 |

## Tech stack

- Frontend: React 19, TypeScript, Vite, Tailwind CSS
- Backend: Python, FastAPI, LangGraph, LangChain
- Model: `gpt-oss-120b` on Cerebras
- Hosting: Vercel, with the API as a Python function in `api/index.py`

## Run locally

You need Node.js, Python 3.10 or newer and a [Cerebras](https://cloud.cerebras.ai/) API key.

```bash
git clone https://github.com/massna-ijaz/Serene-Touch.git
cd Serene-Touch
```

Create `backend/.env`:

```
CEREBRAS_API_KEY=your_key_here
```

Start the backend, which runs at http://localhost:8000:

```bash
cd backend
python -m venv venv
venv\Scripts\activate        # Windows
source venv/bin/activate     # macOS or Linux
pip install -r requirements.txt
python -m uvicorn main:app --reload
```

Start the frontend in a second terminal, from the project folder:

```bash
npm install
npm run dev
```

Open http://localhost:5173. To deploy on Vercel, import the repository and add `CEREBRAS_API_KEY` as an environment variable.

## FAQ

### Is Serene Touch a real store?

No. It is a demo that shows how an AI agent can sell and book in chat. Nothing is charged, shipped or stored.

### Which AI model does it use?

`gpt-oss-120b` through the Cerebras API. The model name is set in `backend/agent.py`.

### How does the agent avoid placing an incomplete order?

Its instructions tell it to ask for the product, name, phone number and address one by one, and to call `place_order` only when it has all four.

### How do I change the products?

Edit `backend/products.json`. The catalog is read when the backend starts and becomes part of the agent's instructions.

## Author

[Massna Ijaz](https://github.com/massna-ijaz), Machine Learning Engineer and Computer Vision Researcher. Portfolio: [massna-ijaz-portfolio.vercel.app](https://massna-ijaz-portfolio.vercel.app)
