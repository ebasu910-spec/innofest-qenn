export function KazakhOrnamentSvg({className = ''}: {className?: string}) {
  return (
    <div className={`w-full flex items-center justify-center overflow-hidden select-none ${className}`} aria-hidden="true">
      <svg
        width="420"
        height="28"
        viewBox="0 0 420 28"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="text-[#B8860B]"
      >
        <line x1="0" y1="14" x2="128" y2="14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
        <line x1="292" y1="14" x2="420" y2="14" stroke="currentColor" strokeWidth="1" strokeOpacity="0.45" />
        {/* Left qoşqar müyiz curl */}
        <path
          d="M138 14 C144 6 154 6 160 14 C154 22 144 22 138 14 Z M164 14 C170 5 180 5 184 14 C180 23 170 23 164 14 Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
        {/* Miniature centered scales emblem */}
        <g stroke="currentColor" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round">
          <line x1="210" y1="5" x2="210" y2="22" />
          <line x1="204" y1="22" x2="216" y2="22" />
          <path d="M198 10 C203 8 207 8 210 10 C213 8 217 8 222 10" />
          <path d="M198 10 L195 16 H201 L198 10 Z" />
          <path d="M222 10 L219 16 H225 L222 10 Z" />
        </g>
        {/* Right qoşqar müyiz curl */}
        <path
          d="M236 14 C240 5 250 5 256 14 C250 23 240 23 236 14 Z M260 14 C266 6 276 6 282 14 C276 22 266 22 260 14 Z"
          stroke="currentColor"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}
