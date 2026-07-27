import { useState, useEffect, useRef } from 'react';
import FormattedMessage from './FormattedMessage';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatBotProps {
  isOpen: boolean;
  onClose: () => void;
}

const INITIAL_MESSAGE: Message = {
  role: 'assistant',
  content: 'Welcome to Serene Touch. How may I assist you with your wellness journey today? 🌿',
};

const API_BASE = import.meta.env.VITE_API_BASE_URL !== undefined 
  ? import.meta.env.VITE_API_BASE_URL 
  : (typeof window !== 'undefined' && (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1')
      ? 'http://localhost:8000' 
      : '');

export default function ChatBot({ isOpen, onClose }: ChatBotProps) {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [sessionId, setSessionId] = useState('');

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // ── Session ID ───────────────────────────────────────────────────────────────
  useEffect(() => {
    let storedId = localStorage.getItem('serene_session_id');
    if (!storedId) {
      storedId = Date.now().toString();
      localStorage.setItem('serene_session_id', storedId);
    }
    setSessionId(storedId);
  }, []);

  // ── Focus input when opened ──────────────────────────────────────────────────
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isOpen]);

  // ── Auto-scroll ──────────────────────────────────────────────────────────────
  useEffect(() => {
    if (messagesContainerRef.current) {
      const { scrollHeight } = messagesContainerRef.current;
      messagesContainerRef.current.scrollTo({ top: scrollHeight, behavior: 'smooth' });
    }
  }, [messages]);

  // ── Clear conversation ───────────────────────────────────────────────────────
  const handleClear = async () => {
    setMessages([INITIAL_MESSAGE]);
    try {
      await fetch(`${API_BASE}/clear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });
    } catch {
      // silently ignore — UI is already reset
    }
  };

  // ── Send (Streaming) ─────────────────────────────────────────────────────────
  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput('');
    setMessages((prev) => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    // Create abort controller for cancellation
    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, session_id: sessionId }),
        signal: controller.signal,
      });

      if (!response.body) throw new Error('No response body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let firstChunk = true;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const raw = decoder.decode(value, { stream: true });

        // Parse SSE lines — format: "data: {...}\n\n"
        const lines = raw.split('\n').filter((l) => l.startsWith('data: '));

        for (const line of lines) {
          try {
            const json = JSON.parse(line.slice(6));
            const token: string = json.token;

            if (token === '[DONE]') break;

            if (firstChunk) {
              // Append a new empty assistant message on first token
              setMessages((prev) => [...prev, { role: 'assistant', content: token }]);
              firstChunk = false;
            } else {
              // Append token to last message
              setMessages((prev) => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                updated[updated.length - 1] = { ...last, content: last.content + token };
                return updated;
              });
            }

            // Sync session_id if returned
            if (json.session_id && json.session_id !== sessionId) {
              setSessionId(json.session_id);
              localStorage.setItem('serene_session_id', json.session_id);
            }
          } catch {
            // skip malformed SSE line
          }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessages((prev) => [
        ...prev,
        {
          role: 'assistant',
          content: "I'm having trouble connecting right now. Please try again in a moment.",
        },
      ]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' && !isLoading) handleSend();
  };

  if (!isOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[90] bg-black/30 backdrop-blur-sm" onClick={onClose} />

      {/* Chat Panel */}
      <div
        className="fixed bottom-6 right-6 z-[100] w-[380px] max-w-[calc(100vw-48px)] flex flex-col rounded-3xl overflow-hidden shadow-2xl border border-white/10"
        style={{ height: '520px', background: 'rgba(10, 6, 8, 0.97)' }}
      >
        {/* ── Header ─────────────────────────────────────────────────── */}
        <div
          className="flex items-center justify-between px-6 py-4 border-b border-white/10"
          style={{ background: 'rgba(255,255,255,0.03)' }}
        >
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center">
              <span className="text-white text-xs">✦</span>
            </div>
            <div>
              <p className="font-['Dancing_Script'] text-white text-lg leading-tight">Serene Touch</p>
              <div className="flex items-center gap-1.5 mt-0.5">
                {/* Pulsing green dot */}
                <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse inline-block" />
                <p className="text-white/40 text-[11px] tracking-wide">Wellness Guide</p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Clear conversation button */}
            <button
              onClick={handleClear}
              title="Clear conversation"
              className="w-8 h-8 flex items-center justify-center rounded-full text-white/40 hover:text-white hover:bg-white/10 transition-all"
            >
              {/* Rotate / reset icon (inline SVG) */}
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" />
                <path d="M3 3v5h5" />
              </svg>
            </button>

            {/* Close button */}
            <button
              onClick={onClose}
              className="w-8 h-8 flex items-center justify-center rounded-full text-white/50 hover:text-white hover:bg-white/10 transition-all"
            >
              ✕
            </button>
          </div>
        </div>

        {/* ── Messages ───────────────────────────────────────────────── */}
        <div
          ref={messagesContainerRef}
          className="flex-1 overflow-y-auto px-5 py-4 space-y-4 scrollbar-hide"
        >
          {messages.map((msg, i) => (
            <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                  <span className="text-white text-[10px]">✦</span>
                </div>
              )}
              <div
                className={`max-w-[80%] px-4 py-3 rounded-2xl text-sm leading-relaxed ${
                  msg.role === 'user'
                    ? 'bg-white text-black rounded-tr-sm font-medium'
                    : 'text-white/90 rounded-tl-sm border border-white/10'
                }`}
                style={msg.role === 'assistant' ? { background: 'rgba(255,255,255,0.06)' } : {}}
              >
                {msg.role === 'assistant' ? (
                  <FormattedMessage content={msg.content} />
                ) : (
                  msg.content
                )}
                {/* Blinking cursor while streaming the last assistant msg */}
                {isLoading && i === messages.length - 1 && msg.role === 'assistant' && (
                  <span className="inline-block w-0.5 h-3.5 bg-amber-200/80 ml-1 animate-pulse align-middle" />
                )}
              </div>
            </div>
          ))}

          {/* Typing dots (only before first streaming token arrives) */}
          {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className="flex justify-start">
              <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center mr-2 mt-1 flex-shrink-0">
                <span className="text-white text-[10px]">✦</span>
              </div>
              <div
                className="px-4 py-3 rounded-2xl rounded-tl-sm border border-white/10"
                style={{ background: 'rgba(255,255,255,0.06)' }}
              >
                <div className="flex gap-1 items-center h-4">
                  <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ── Input ──────────────────────────────────────────────────── */}
        <div className="px-4 py-4 border-t border-white/10" style={{ background: 'rgba(255,255,255,0.02)' }}>
          <div
            className="flex items-center gap-2 rounded-2xl px-4 py-2.5 border border-white/10"
            style={{ background: 'rgba(255,255,255,0.06)' }}
          >
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              placeholder="Ask about your wellness journey…"
              className="flex-1 bg-transparent text-white text-sm placeholder-white/30 outline-none disabled:opacity-50"
            />
            <button
              onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="w-8 h-8 rounded-xl bg-white flex items-center justify-center flex-shrink-0 hover:bg-white/90 transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <p className="text-center text-white/20 text-[10px] mt-2 tracking-wide">
            Serene Touch · Luxury Wellness AI
          </p>
        </div>
      </div>
    </>
  );
}
