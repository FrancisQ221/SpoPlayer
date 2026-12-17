import React from "react";

interface TurntableTonearmProps {
  isPlaying: boolean;
}

export function TurntableTonearm({ isPlaying }: TurntableTonearmProps) {
  return (
    <div className="pointer-events-none absolute -top-2 right-0 w-[70px] h-[140px] z-20 select-none" style={{ transformOrigin: "top right" }}>
      {/* Tonearm Rest Stand (Fixed on turntable deck) */}
      <div className="absolute top-[44px] right-[7px] w-2 h-3.5 flex flex-col items-center pointer-events-none opacity-80">
        <div className="w-1.5 h-1 rounded-t-sm bg-gradient-to-r from-[#2a292d] via-[#4a474f] to-[#1c1b1e] border-t border-white/20" />
        <div className="w-0.5 h-2.5 bg-gradient-to-b from-[#3a393e] to-[#1a191c]" />
      </div>

      {/* Pivoting Tonearm Assembly */}
      <div
        className="w-full h-full transition-transform duration-1000 ease-[cubic-bezier(0.25,1,0.5,1)]"
        style={{
          transformOrigin: "52.5px 17.5px",
          transform: isPlaying ? "rotate(7deg)" : "rotate(-18deg)",
        }}
      >
        <svg
          viewBox="0 0 140 280"
          className="w-full h-full overflow-visible drop-shadow-[0_12px_18px_rgba(0,0,0,0.85)]"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            {/* Brass / Metallic Tube Gradient */}
            <linearGradient id="tonearmBrassTube" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="var(--accent-primary, #d4a373)" />
              <stop offset="35%" stopColor="#f5d6a8" />
              <stop offset="65%" stopColor="var(--accent-primary, #d4a373)" />
              <stop offset="100%" stopColor="#684a25" />
            </linearGradient>

            {/* Specular Highlight along Tube */}
            <linearGradient id="tonearmSpecular" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor="#ffffff" stopOpacity="0.8" />
              <stop offset="50%" stopColor="#ffe6c2" stopOpacity="0.4" />
              <stop offset="100%" stopColor="#ffffff" stopOpacity="0.1" />
            </linearGradient>

            {/* Counterweight Gradient */}
            <linearGradient id="counterweightGrad" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#252427" />
              <stop offset="30%" stopColor="#4a484e" />
              <stop offset="60%" stopColor="#1a191c" />
              <stop offset="85%" stopColor="var(--accent-primary, #d4a373)" />
              <stop offset="100%" stopColor="#252427" />
            </linearGradient>

            {/* Gimbal Ring Gradient */}
            <radialGradient id="gimbalGrad" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="#1e1e21" />
              <stop offset="60%" stopColor="#2e2d33" />
              <stop offset="85%" stopColor="var(--accent-primary, #d4a373)" />
              <stop offset="100%" stopColor="#0e0e10" />
            </radialGradient>

            {/* Needle Glow Filter */}
            <filter id="needleAura" x="-50%" y="-50%" width="200%" height="200%">
              <feGaussianBlur stdDeviation="3.5" result="blur" />
              <feComposite in="SourceGraphic" in2="blur" operator="over" />
            </filter>
          </defs>

          {/* 1. Counterweight Extension (behind the pivot) */}
          <g id="counterweight-assembly">
            {/* Rear Stub Shaft */}
            <path
              d="M 105 35 L 122 18"
              stroke="url(#tonearmBrassTube)"
              strokeWidth="5"
              strokeLinecap="round"
            />
            {/* Cylindrical Counterweight Barrel */}
            <g transform="translate(112, 8) rotate(-45)">
              <rect
                x="0"
                y="0"
                width="14"
                height="18"
                rx="2"
                fill="url(#counterweightGrad)"
                stroke="rgba(255,255,255,0.15)"
                strokeWidth="0.8"
              />
              {/* Dial markings on weight */}
              <line x1="4" y1="2" x2="4" y2="16" stroke="rgba(255,255,255,0.4)" strokeWidth="0.7" />
              <line x1="7" y1="4" x2="7" y2="14" stroke="var(--accent-primary, #d4a373)" strokeWidth="0.8" />
              <line x1="10" y1="2" x2="10" y2="16" stroke="rgba(255,255,255,0.4)" strokeWidth="0.7" />
            </g>
          </g>

          {/* 2. Gimbal Pivot & Bearing Base (at 105, 35) */}
          <g id="gimbal-base">
            {/* Outer Mounting Ring */}
            <circle
              cx="105"
              cy="35"
              r="17"
              fill="url(#gimbalGrad)"
              stroke="rgba(255,255,255,0.12)"
              strokeWidth="1.2"
            />
            {/* Inner Brass Ring */}
            <circle
              cx="105"
              cy="35"
              r="12"
              fill="#18171a"
              stroke="var(--accent-primary, #d4a373)"
              strokeWidth="1.2"
              strokeDasharray="4 2"
            />
            {/* Pivot Jewel Cap */}
            <circle
              cx="105"
              cy="35"
              r="6.5"
              fill="url(#tonearmBrassTube)"
              stroke="#0e0e10"
              strokeWidth="0.8"
            />
            <circle cx="105" cy="35" r="2.5" fill="#121214" />
            {/* Cueing Arm Lift Lever */}
            <path
              d="M 94 40 Q 90 47 88 52"
              stroke="#3d3c42"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <circle cx="88" cy="52" r="2" fill="var(--accent-primary, #d4a373)" />
          </g>

          {/* 3. Seamless S-Curved Tonearm Tube */}
          {/* Main Solid Metallic Tube */}
          <path
            d="M 105 35 C 103 80, 93 130, 78 175 C 68 206, 56 226, 44 240"
            stroke="url(#tonearmBrassTube)"
            strokeWidth="5.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {/* Subtle Specular Metallic Highlight Line */}
          <path
            d="M 104 36 C 102 80, 92 130, 77 175 C 67 206, 55 226, 43 239"
            stroke="url(#tonearmSpecular)"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* 4. Headshell & Cartridge Assembly (Directly bonded to tube end at 44, 240) */}
          <g id="cartridge-assembly">
            {/* Connector Locking Collar */}
            <circle
              cx="44"
              cy="240"
              r="3.5"
              fill="url(#tonearmBrassTube)"
              stroke="#121214"
              strokeWidth="0.8"
            />

            {/* Headshell Body (Angled to track vinyl grooves properly) */}
            {/* Precision path forming the sleek headshell */}
            <polygon
              points="45,237 32,256 26,252 39,233"
              fill="#1e1d21"
              stroke="var(--accent-primary, #d4a373)"
              strokeWidth="0.9"
            />
            {/* Headshell Top Accent Stripe */}
            <line
              x1="41"
              y1="235"
              x2="30"
              y2="251"
              stroke="var(--accent-primary, #d4a373)"
              strokeWidth="1.2"
            />

            {/* Ergonomic Finger Lift Hook */}
            <path
              d="M 39 233 Q 36 224 41 221"
              stroke="url(#tonearmBrassTube)"
              strokeWidth="1.4"
              strokeLinecap="round"
              fill="none"
            />

            {/* Cartridge (Phono Pick-up block underneath) */}
            <polygon
              points="34,253 27,263 23,260 30,250"
              fill="#111013"
              stroke="rgba(255,255,255,0.2)"
              strokeWidth="0.6"
            />

            {/* Stylus Cantilever (Fine metal needle arm) */}
            <line
              x1="25"
              y1="261"
              x2="19"
              y2="270"
              stroke="#e8e5ec"
              strokeWidth="1.2"
              strokeLinecap="round"
            />

            {/* Diamond Needle Tip at (19, 270) */}
            <circle
              cx="19"
              cy="270"
              r="1.2"
              fill={isPlaying ? "var(--turntable-needle, #ffffff)" : "#a3a1a8"}
            />

            {/* Glowing Needle Microgroove Light (When Playing) */}
            {isPlaying && (
              <g id="needle-active-light">
                {/* Needle Point Glow */}
                <circle
                  cx="19"
                  cy="270"
                  r="3.5"
                  fill="var(--turntable-needle, #ffdead)"
                  filter="url(#needleAura)"
                  opacity="0.95"
                />
                {/* Soft ambient reflection cone on vinyl grooves */}
                <ellipse
                  cx="19"
                  cy="271"
                  r="7"
                  fill="var(--turntable-needle-halo, rgba(212,163,115,0.55))"
                  filter="url(#needleAura)"
                />
                <circle
                  cx="19"
                  cy="270"
                  r="1.2"
                  fill="#ffffff"
                />
              </g>
            )}
          </g>
        </svg>
      </div>
    </div>
  );
}
