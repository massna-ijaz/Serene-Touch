import { useState, useEffect, useRef } from 'react';
import FormattedMessage from './FormattedMessage';

interface Message {
  role: 'user' | 'assistant';
  content: string;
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

interface ChatInterfaceProps {
  sessionId: string;
  onNewChat: () => void;
  onFirstMessage?: (message: string) => void;
}

export default function ChatInterface({ sessionId, onNewChat, onFirstMessage }: ChatInterfaceProps) {
  const [messages, setMessages] = useState<Message[]>([INITIAL_MESSAGE]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // Auto-scroll on new messages
  useEffect(() => {
    if (messagesContainerRef.current) {
      messagesContainerRef.current.scrollTo({
        top: messagesContainerRef.current.scrollHeight,
        behavior: 'smooth',
      });
    }
  }, [messages]);

  // Reset messages when sessionId changes
  useEffect(() => {
    setMessages([INITIAL_MESSAGE]);
  }, [sessionId]);

  // Clear conversation
  const handleClear = async () => {
    setMessages([INITIAL_MESSAGE]);
    try {
      await fetch(`${API_BASE}/clear`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });
    } catch { /* silent */ }
  };

  // Send message (streaming SSE)
  const handleSend = async () => {
    if (!input.trim() || isLoading) return;
    const userMessage = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsLoading(true);

    if (messages.length === 1 && onFirstMessage) {
      onFirstMessage(userMessage);
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    try {
      const response = await fetch(`${API_BASE}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: userMessage, session_id: sessionId }),
        signal: controller.signal,
      });
      if (!response.body) throw new Error('No body');

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let firstChunk = true;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const raw = decoder.decode(value, { stream: true });
        const lines = raw.split('\n').filter(l => l.startsWith('data: '));

        for (const line of lines) {
          try {
            const json = JSON.parse(line.slice(6));
            const token: string = json.token;
            if (token === '[DONE]') break;

            if (firstChunk) {
              setMessages(prev => [...prev, { role: 'assistant', content: token }]);
              firstChunk = false;
            } else {
              setMessages(prev => {
                const updated = [...prev];
                const last = updated[updated.length - 1];
                updated[updated.length - 1] = { ...last, content: last.content + token };
                return updated;
              });
            }
          } catch { /* skip malformed line */ }
        }
      }
    } catch (err: unknown) {
      if (err instanceof Error && err.name === 'AbortError') return;
      setMessages(prev => [...prev, {
        role: 'assistant',
        content: "I'm having trouble connecting right now. Please try again in a moment.",
      }]);
    } finally {
      setIsLoading(false);
      abortControllerRef.current = null;
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex-1 flex flex-col h-full relative overflow-hidden"
      style={{ background: 'linear-gradient(160deg, #0a0608 0%, #0a0f1a 50%, #0a0608 100%)' }}>

      {/* ── Top Bar ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/8 flex-shrink-0"
        style={{ background: 'rgba(255,255,255,0.02)' }}>
        <div className="flex items-center gap-3">
          <div className="w-7 h-7 rounded-full bg-white/10 flex items-center justify-center">
            <span className="text-white text-xs">✦</span>
          </div>
          <div>
            <span className="font-['Dancing_Script'] text-white text-lg">Serene Touch</span>
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse inline-block" />
              <span className="text-white/40 text-[11px] tracking-wide">Wellness Guide</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Clear button */}
          <button onClick={handleClear} title="Clear conversation"
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-white/40 hover:text-white hover:bg-white/8 transition-all text-xs tracking-wide border border-white/10">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8" /><path d="M3 3v5h5" />
            </svg>
            Clear chat
          </button>

          {/* New chat button (mobile) */}
          <button onClick={onNewChat} title="New chat"
            className="md:hidden flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white/10 text-white text-xs border border-white/10">
            + New
          </button>
        </div>
      </div>

      {/* ── Messages ─────────────────────────────────────────────────────────── */}
      <div ref={messagesContainerRef}
        className="flex-1 overflow-y-auto scrollbar-hide px-4 py-6 md:px-8">
        <div className="w-full space-y-6">
          {messages.map((msg, i) => (
            <div key={i} className={`flex gap-3 ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
              {msg.role === 'assistant' && (
                <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 mt-1 border border-white/10">
                  <span className="text-white text-xs">✦</span>
                </div>
              )}

              <div className={`max-w-[80%] md:max-w-[75%] px-5 py-3.5 rounded-2xl text-sm leading-relaxed ${
                msg.role === 'user'
                  ? 'bg-white text-black font-medium rounded-tr-sm'
                  : 'text-white/90 rounded-tl-sm border border-white/10 bg-white/5 backdrop-blur-sm'
              }`}>
                {msg.role === 'assistant' ? (
                  <FormattedMessage content={msg.content} />
                ) : (
                  msg.content
                )}
                {isLoading && i === messages.length - 1 && msg.role === 'assistant' && (
                  <span className="inline-block w-0.5 h-4 bg-amber-200/80 ml-1 animate-pulse align-middle" />
                )}
              </div>

              {msg.role === 'user' && (
                <div className="w-8 h-8 rounded-full bg-white/20 flex items-center justify-center flex-shrink-0 mt-1 border border-white/20">
                  <span className="text-white text-xs font-semibold">U</span>
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator */}
          {isLoading && messages[messages.length - 1]?.role !== 'assistant' && (
            <div className="flex gap-3 justify-start">
              <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center flex-shrink-0 border border-white/10">
                <span className="text-white text-xs">✦</span>
              </div>
              <div className="px-5 py-3.5 rounded-2xl rounded-tl-sm border border-white/10 bg-white/5">
                <div className="flex gap-1 items-center h-4">
                  <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1.5 h-1.5 bg-white/50 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ── Input Area ───────────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 px-4 pb-4 pt-2 md:px-8"
        style={{ background: 'rgba(10,6,8,0.9)' }}>
        <div className="w-full">
          {/* Suggested Actions */}
          {messages.length === 1 && (
            <div className="flex flex-wrap gap-2 mb-3 px-1">
              <button onClick={() => setInput("I would like to buy a product")} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-1.5">
                🛍️ Buy Product
              </button>
              <button onClick={() => setInput("Show me your product catalog")} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-1.5">
                ✨ View Catalog
              </button>
              <button onClick={() => setInput("I want to book an online consultation")} className="px-3 py-1.5 bg-white/5 border border-white/10 rounded-full text-xs text-white/70 hover:bg-white/10 hover:text-white transition-colors flex items-center gap-1.5">
                📅 Book Consultation
              </button>
            </div>
          )}

          <div className="flex items-end gap-3 rounded-2xl px-4 py-3 border border-white/15 focus-within:border-white/30 transition-colors"
            style={{ background: 'rgba(255,255,255,0.05)' }}>
            <textarea
              ref={inputRef}
              value={input}
              onChange={e => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              disabled={isLoading}
              rows={1}
              placeholder="Ask about your wellness journey… (Enter to send)"
              className="flex-1 bg-transparent text-white text-sm placeholder-white/25 outline-none resize-none disabled:opacity-50 max-h-32 leading-relaxed"
              style={{ scrollbarWidth: 'none' }}
            />
            <button onClick={handleSend}
              disabled={isLoading || !input.trim()}
              className="w-9 h-9 rounded-xl bg-white flex items-center justify-center flex-shrink-0 hover:bg-white/90 transition-all disabled:opacity-30 disabled:cursor-not-allowed mb-0.5">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none">
                <path d="M22 2L11 13" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M22 2L15 22L11 13L2 9L22 2Z" stroke="black" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
              </svg>
            </button>
          </div>
          <p className="text-center text-white/15 text-[10px] mt-2 tracking-wide">
            Serene Touch · Luxury Wellness AI · Always consult a professional for medical advice
          </p>
        </div>
      </div>
    </div>
  );
}
