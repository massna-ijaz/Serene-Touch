# 🌿 Serene Touch — Luxury Wellness & LangGraph AI Assistant

**Serene Touch** is a modern, high-aesthetic web application for a luxury beauty & wellness brand. It features a dark-themed UI built with React & Tailwind CSS, powered by an intelligent **LangGraph State Graph Agent** using **Groq (Llama-3.3-70b)** and **FastAPI**.

---

## ✨ Features

- **🌿 Serene Luxury Aesthetic**: Dark mode UI with smooth parallax effects, glassmorphism, and responsive design.
- **🤖 LangGraph State Machine Agent**:
  - Multi-turn stateful dialogue with session memory.
  - Dynamic tool routing using LangGraph ReAct Agent nodes.
  - Step-by-step interactive flow for user data collection.
- **🛠️ Integrated Tool Capabilities**:
  - `check_stock`: Live inventory checking for catalog products.
  - `place_order`: Automated order placement with total calculations and receipt generation.
  - `book_consultation`: Online consultation booking with a 3-day callback commitment.
- **⚡ Real-time SSE Streaming**: Token-by-token streaming responses directly to the React frontend.
- **🌐 Vercel Serverless Ready**: Full-stack deployment configured via Vercel Python Serverless Functions and Vite static hosting.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS |
| **Backend** | FastAPI, Uvicorn, Python 3.10+ |
| **AI / Agentic Graph** | LangGraph, LangChain, Groq API (`llama-3.3-70b-versatile`) |
| **Deployment** | Vercel Serverless Functions (`api/index.py`), Vercel Static Hosting |

---

## 📂 Project Structure

```
Serene-Touch/
├── api/
│   ├── index.py           # Vercel serverless function entrypoint
│   └── requirements.txt   # Vercel backend dependencies
├── backend/
│   ├── agent.py           # LangGraph ReAct agent & tools logic
│   ├── main.py            # FastAPI streaming endpoints (/chat, /clear)
│   ├── products.json      # Product catalog data
│   └── state_manager.py   # In-memory session message history
├── src/
│   ├── components/
│   │   ├── ChatInterface.tsx # Chat interface with action buttons
│   │   ├── ChatLayout.tsx    # Sidebar session history layout
│   │   ├── Hero.tsx          # Video hero section
│   │   └── QuoteSection.tsx  # Parallax brand quote section
│   ├── App.tsx
│   └── index.css          # Design system & Tailwind styles
├── vercel.json            # Vercel routing & build configuration
├── requirements.txt       # Root Python requirements
└── README.md
```

---

## 🚀 Getting Started (Local Development)

### 1. Prerequisites
- Node.js (v18+)
- Python (v3.10+)
- Groq API Key (from [Groq Console](https://console.groq.com/))

### 2. Environment Setup
Create a `.env` file in the `backend/` directory:
```env
GROQ_API_KEY=your_groq_api_key_here
```

### 3. Backend Setup
```bash
cd backend
python -m venv venv
# On Windows:
.\venv\Scripts\activate
# On macOS/Linux:
source venv/bin/activate

pip install -r requirements.txt
python -m uvicorn main:app --reload
```
Backend runs at `http://localhost:8000`.

### 4. Frontend Setup
In the root directory:
```bash
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## 🌐 Vercel Deployment

1. Import this repository into Vercel.
2. In **Project Settings -> Environment Variables**, add:
   - `GROQ_API_KEY` = *your_groq_api_key*
3. Click **Deploy**. Vercel will automatically build the Vite frontend and host the FastAPI serverless functions via `api/index.py`.

---

## 📄 Documentation
For detailed system architecture, graph flow, and state routing diagrams, see [ARCHITECTURE.md](./ARCHITECTURE.md).
