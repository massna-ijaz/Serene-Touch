import React from 'react';

interface FormattedMessageProps {
  content: string;
}

export default function FormattedMessage({ content }: FormattedMessageProps) {
  // Strip out system tool messages
  const cleanText = content.replace(/\n\*\[System: using tool (.*)\.\.\.\]\*\n/g, '').trim();

  // Check if content looks like a structured receipt/confirmation box
  const isCard = cleanText.includes('SERENE TOUCH —') || cleanText.includes('ORDER RECEIPT') || cleanText.includes('CONSULTATION BOOKED');

  // Split lines
  const lines = cleanText.split('\n');

  return (
    <div className={`space-y-2 ${isCard ? 'bg-white/5 border border-amber-500/20 rounded-xl p-4 my-1 shadow-lg shadow-black/40 backdrop-blur-md' : ''}`}>
      {lines.map((line, idx) => {
        const trimmed = line.trim();

        // Empty line
        if (!trimmed) {
          return <div key={idx} className="h-1.5" />;
        }

        // Section header / Divider line
        if (trimmed.startsWith('────────') || trimmed.startsWith('--------')) {
          return <div key={idx} className="my-2 border-b border-white/15" />;
        }

        // Card Title / Header
        if (trimmed.includes('SERENE TOUCH —') || trimmed.startsWith('📋') || trimmed.startsWith('🧾')) {
          return (
            <div key={idx} className="font-serif text-base tracking-wide font-semibold text-amber-200/95 flex items-center gap-2 pb-1">
              {formatInlineText(trimmed)}
            </div>
          );
        }

        // Bullet point lines (- or • or * or ✨)
        if (trimmed.startsWith('•') || trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
          const itemText = trimmed.replace(/^[•\-\*]\s*/, '');
          return (
            <div key={idx} className="flex items-start gap-2.5 pl-1 my-1">
              <span className="text-amber-300/80 text-xs mt-1 font-serif">✦</span>
              <span className="flex-1 leading-relaxed">{formatInlineText(itemText)}</span>
            </div>
          );
        }

        // Standard line
        return (
          <p key={idx} className="leading-relaxed">
            {formatInlineText(trimmed)}
          </p>
        );
      })}
    </div>
  );
}

// Helper to format inline markdown like **bold**, *italic*, $price, etc.
function formatInlineText(text: string): React.ReactNode {
  // Regex to split by bold (**text**) and italic (*text*)
  const parts = text.split(/(\*\*.*?\*\*|\*.*?\*)/g);

  return parts.map((part, index) => {
    if (part.startsWith('**') && part.endsWith('**')) {
      const boldContent = part.slice(2, -2);
      return (
        <strong key={index} className="font-semibold text-white tracking-wide">
          {boldContent}
        </strong>
      );
    }
    if (part.startsWith('*') && part.endsWith('*')) {
      const italicContent = part.slice(1, -1);
      return (
        <em key={index} className="italic text-amber-100/90 font-light">
          {italicContent}
        </em>
      );
    }
    return part;
  });
}
