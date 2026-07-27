import { useState, useEffect } from 'react';
import ChatInterface from './ChatInterface';

interface Session {
  id: string;
  label: string;
}

interface ChatLayoutProps {
  onExit: () => void;
}

export default function ChatLayout({ onExit }: ChatLayoutProps) {
  const [sessions, setSessions] = useState<Session[]>([]);
  const [activeSessionId, setActiveSessionId] = useState('');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState('');
  const [editTitle, setEditTitle] = useState('');

  // Load / create session on mount
  useEffect(() => {
    const storedSessions = localStorage.getItem('serene_sessions');
    const storedActive = localStorage.getItem('serene_session_id');
    
    if (storedSessions) {
      try {
        const parsed = JSON.parse(storedSessions);
        if (parsed.length > 0) {
          setSessions(parsed);
          const defaultActive = storedActive && parsed.some((s: Session) => s.id === storedActive) ? storedActive : parsed[0].id;
          setActiveSessionId(defaultActive);
          return;
        }
      } catch (e) {}
    }

    const newId = Date.now().toString();
    const now = new Date();
    const label = `Chat – ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
    localStorage.setItem('serene_session_id', newId);
    const initialSession = { id: newId, label };
    localStorage.setItem('serene_sessions', JSON.stringify([initialSession]));
    setActiveSessionId(newId);
    setSessions([initialSession]);
  }, []);

  const handleNewChat = () => {
    const newId = Date.now().toString();
    const now = new Date();
    const label = `Chat – ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}`;
    localStorage.setItem('serene_session_id', newId);
    setActiveSessionId(newId);
    setSessions(prev => {
      const newSessions = [{ id: newId, label }, ...prev];
      localStorage.setItem('serene_sessions', JSON.stringify(newSessions));
      return newSessions;
    });
    setSidebarOpen(false);
  };

  const handleUpdateSessionTitle = (sessionId: string, newTitle: string) => {
    setSessions(prev => {
      const newSessions = prev.map(s => s.id === sessionId ? { ...s, label: newTitle } : s);
      localStorage.setItem('serene_sessions', JSON.stringify(newSessions));
      return newSessions;
    });
  };

  const handleFirstMessage = (message: string) => {
    const words = message.trim().split(/\s+/);
    const summary = words.length > 4 ? words.slice(0, 4).join(' ') + '...' : message;
    handleUpdateSessionTitle(activeSessionId, summary);
  };

  const handleDeleteSession = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setSessions(prev => {
      const newSessions = prev.filter(s => s.id !== id);
      if (newSessions.length === 0) {
        const newId = Date.now().toString();
        const now = new Date();
        const label = `Chat – ${now.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
        const initialSession = { id: newId, label };
        localStorage.setItem('serene_sessions', JSON.stringify([initialSession]));
        localStorage.setItem('serene_session_id', newId);
        setActiveSessionId(newId);
        return [initialSession];
      }
      localStorage.setItem('serene_sessions', JSON.stringify(newSessions));
      if (activeSessionId === id) {
        setActiveSessionId(newSessions[0].id);
        localStorage.setItem('serene_session_id', newSessions[0].id);
      }
      return newSessions;
    });
  };

  const handleSaveRename = (id: string) => {
    if (editTitle.trim()) {
      handleUpdateSessionTitle(id, editTitle.trim());
    }
    setEditingSessionId('');
  };

  return (
    <div className="flex h-screen w-full overflow-hidden" style={{ background: '#0a0608' }}>

      {/* ── Mobile Backdrop ──────────────────────────────────────────────────── */}
      {sidebarOpen && (
        <div className="fixed inset-0 z-20 bg-black/50 md:hidden"
          onClick={() => setSidebarOpen(false)} />
      )}

      {/* ── Left Sidebar ─────────────────────────────────────────────────────── */}
      <aside className={`
        fixed md:relative inset-y-0 left-0 z-30
        w-[260px] md:w-[280px] flex-shrink-0 flex flex-col
        border-r border-white/8 transition-transform duration-300 ease-in-out
        ${sidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
      `} style={{ background: 'rgba(10, 6, 8, 0.97)', backdropFilter: 'blur(20px)' }}>

        {/* Logo */}
        <div className="px-5 pt-6 pb-4 border-b border-white/8">
          <button onClick={onExit} className="flex items-center gap-2 group mb-5">
            <span className="font-['Dancing_Script'] text-white text-2xl group-hover:opacity-70 transition-opacity">
              Serene Touch
            </span>
          </button>

          {/* New Chat button */}
          <button onClick={handleNewChat}
            className="w-full flex items-center justify-center gap-2 bg-white text-black py-2.5 rounded-full text-sm font-medium tracking-wide hover:bg-white/90 transition-all button-glow">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round">
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Chat
          </button>
        </div>

        {/* Session List */}
        <div className="flex-1 overflow-y-auto px-3 py-4 scrollbar-hide space-y-1">
          <p className="text-white/30 text-[10px] uppercase tracking-widest px-2 mb-2">Recent</p>
          {sessions.map(s => (
            <div key={s.id} className="relative group">
              <div
                role="button"
                tabIndex={0}
                onClick={() => { setActiveSessionId(s.id); localStorage.setItem('serene_session_id', s.id); setSidebarOpen(false); }}
                className={`w-full text-left px-3 py-2.5 rounded-xl text-sm transition-all flex items-center justify-between cursor-pointer ${
                  s.id === activeSessionId
                    ? 'bg-white/10 text-white border border-white/10'
                    : 'text-white/50 hover:text-white hover:bg-white/5'
                }`}>
                <div className="flex items-center gap-2 truncate flex-1">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" className="flex-shrink-0 opacity-60">
                    <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
                  </svg>
                  {editingSessionId === s.id ? (
                    <input
                      type="text"
                      value={editTitle}
                      onChange={e => setEditTitle(e.target.value)}
                      onBlur={() => handleSaveRename(s.id)}
                      onKeyDown={e => {
                        if (e.key === 'Enter') handleSaveRename(s.id);
                        if (e.key === 'Escape') setEditingSessionId('');
                      }}
                      className="bg-transparent border-b border-white/30 text-white outline-none w-full truncate"
                      autoFocus
                      onClick={e => e.stopPropagation()}
                    />
                  ) : (
                    <span className="truncate">{s.label}</span>
                  )}
                </div>
                
                {editingSessionId !== s.id && (
                  <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity gap-1 ml-2">
                    <button onClick={(e) => { e.stopPropagation(); setEditingSessionId(s.id); setEditTitle(s.label); }} className="p-1 hover:bg-white/20 rounded text-white/70 hover:text-white transition-colors" title="Rename">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>
                    </button>
                    <button onClick={(e) => handleDeleteSession(e, s.id)} className="p-1 hover:bg-white/20 rounded text-white/70 hover:text-white transition-colors" title="Delete">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>
                    </button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>

        {/* Footer */}
        <div className="px-5 py-4">
          <p className="text-white/25 text-[10px] tracking-wide">Serene Touch</p>
          <p className="text-white/20 text-[10px]">Massna Ijaz</p>
        </div>
      </aside>

      {/* ── Main Area ────────────────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile top bar with hamburger */}
        <div className="md:hidden flex items-center gap-3 px-4 py-3 border-b border-white/8 flex-shrink-0"
          style={{ background: 'rgba(10,6,8,0.9)' }}>
          <button onClick={() => setSidebarOpen(!sidebarOpen)}
            className="w-8 h-8 flex flex-col justify-center gap-1.5 items-center">
            <span className="w-5 h-[1.5px] bg-white/70 rounded-full" />
            <span className="w-5 h-[1.5px] bg-white/70 rounded-full" />
            <span className="w-5 h-[1.5px] bg-white/70 rounded-full" />
          </button>
          <span className="font-['Dancing_Script'] text-white text-xl">Serene Touch</span>
        </div>

        {/* Chat Interface */}
        {activeSessionId && (
          <ChatInterface
            key={activeSessionId}
            sessionId={activeSessionId}
            onNewChat={handleNewChat}
            onFirstMessage={handleFirstMessage}
          />
        )}
      </div>
    </div>
  );
}
