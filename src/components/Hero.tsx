import { useState, useEffect } from 'react';

interface HeroProps {
  onChatOpen: () => void;
}

export default function Hero({ onChatOpen }: HeroProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 50);
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  return (
    <section className="relative h-screen w-full overflow-hidden">
      {/* Background Video */}
      <video
        autoPlay
        muted
        loop
        playsInline
        className="absolute inset-0 w-full h-full object-cover"
        src="https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20260613_180732_a54afbf6-b30d-470e-861f-669871f09f67.mp4"
      />

      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-black/20" />

      {/* Fixed Navbar — brand logo only */}
      <nav
        className={`fixed top-0 left-0 right-0 z-50 flex justify-between items-center px-6 md:px-12 py-5 transition-all duration-300 ${
          scrolled ? 'bg-[#0a0608]/80 backdrop-blur-md border-b border-white/10 py-4' : 'bg-transparent'
        }`}
      >
        {/* Brand Name */}
        <div className="font-['Dancing_Script'] text-2xl md:text-3xl text-white relative z-50">
          Serene Touch
        </div>

        {/* Mobile Hamburger */}
        <button
          className="md:hidden relative z-50 w-8 h-8 flex flex-col justify-center items-center gap-1.5 focus:outline-none"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          <span
            className="w-6 h-[2px] bg-white rounded-full transition-all duration-500 origin-center"
            style={{
              transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)',
              transform: menuOpen ? 'translateY(8px) rotate(45deg)' : 'translateY(0) rotate(0)',
            }}
          />
          <span
            className="w-6 h-[2px] bg-white rounded-full transition-all duration-500"
            style={{
              transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)',
              opacity: menuOpen ? 0 : 1,
              transform: menuOpen ? 'scale(0)' : 'scale(1)',
            }}
          />
          <span
            className="w-6 h-[2px] bg-white rounded-full transition-all duration-500 origin-center"
            style={{
              transitionTimingFunction: 'cubic-bezier(0.22,1,0.36,1)',
              transform: menuOpen ? 'translateY(-8px) rotate(-45deg)' : 'translateY(0) rotate(0)',
            }}
          />
        </button>
      </nav>

      {/* Mobile Menu */}
      <div
        className={`fixed top-0 right-0 h-screen w-[85%] max-w-[340px] bg-[#0a0608]/95 backdrop-blur-xl border-l border-white/10 z-40 flex flex-col px-8 pt-32 pb-8 transition-transform duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
          menuOpen ? 'translate-x-0' : 'translate-x-full'
        } md:hidden`}
      >
        <div className="font-['Dancing_Script'] text-2xl text-white">Serene Touch</div>
      </div>

      {/* Backdrop to close mobile menu */}
      {menuOpen && (
        <div className="fixed inset-0 bg-black/40 z-30 md:hidden" onClick={() => setMenuOpen(false)} />
      )}

      {/* Center Content */}
      <div className="absolute inset-0 flex flex-col items-center justify-center -mt-[120px] px-4 pointer-events-none z-10">
        <h1 className="font-instrument text-white text-[36px] md:text-7xl lg:text-[110px] leading-[0.9] tracking-tight text-center text-glow max-w-[90vw]">
          Gentle touch.<br />Radiant presence.
        </h1>
        <p className="text-white/70 text-sm md:text-base text-center mt-5 md:mt-7 max-w-xl font-light">
          Expert beauty and holistic wellness, delivered with warmth and intention.
        </p>
        <button
          className="pointer-events-auto bg-white text-black px-8 py-3.5 rounded-full font-medium text-sm tracking-wide hover:bg-white/90 transition-all duration-300 button-glow mt-6 md:mt-9"
          onClick={onChatOpen}
        >
          Begin your renewal
        </button>
      </div>
    </section>
  );
}
