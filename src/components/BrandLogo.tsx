import { useState } from 'react';

const LOGO_SRC = '/src/assets/images/company_logo_emblem_1796473325668.jpg';

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES = {
  sm: 'w-9 h-9',
  md: 'w-12 h-12',
  lg: 'w-20 h-20',
};

export function BrandLogo({ size = 'md', className = '' }: BrandLogoProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 bg-[#081426] ring-2 ring-[#d4a843]/70 shadow-md ${SIZE_CLASSES[size]} ${className}`}
    >
      {!failed ? (
        <img
          src={LOGO_SRC}
          alt="Sajid Trading emblem"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover scale-105"
        />
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-[#0b1c36] to-[#06101f]">
          <svg
            viewBox="0 0 48 48"
            className="w-2/3 h-2/3"
            fill="none"
            aria-hidden="true"
          >
            <circle cx="24" cy="24" r="19" stroke="#D4A843" strokeWidth="2.5" />
            <path d="M15 29L24 15L33 29" stroke="#F0CF72" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M19 29L24 21L29 29" stroke="#22D3EE" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      )}
    </div>
  );
}
