import { useState } from 'react';
import Hero from './components/Hero';
import QuoteSection from './components/QuoteSection';
import ChatLayout from './components/ChatLayout';

function App() {
  const [isChatOpen, setIsChatOpen] = useState(false);

  if (isChatOpen) {
    return <ChatLayout onExit={() => setIsChatOpen(false)} />;
  }

  return (
    <div className="bg-[#0a0608] min-h-screen">
      <Hero onChatOpen={() => setIsChatOpen(true)} />
      <QuoteSection />
    </div>
  );
}

export default App;
