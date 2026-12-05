interface ScalesIllustrationProps {
  caption?: string;
  className?: string;
}

export function ScalesIllustration({caption, className = ''}: ScalesIllustrationProps) {
  return (
    <div className={`mx-auto flex flex-col items-center justify-center select-none ${className}`}>
      <style>{`
        .q{width:min(240px,80vw);overflow:visible;fill:none;stroke:#B8860B;stroke-width:.75;stroke-linecap:round;stroke-linejoin:round}
        .q .b,.q .l,.q .r{animation:3.5s ease-in-out infinite alternate}
        .q .b{transform-box:view-box;transform-origin:12px 5px;animation-name:qb}
        .q .l{animation-name:ql}
        .q .r{animation-name:qr}
        @keyframes qb{from{transform:rotate(-4deg)}to{transform:rotate(4deg)}}
        @keyframes ql{from{transform:translate(.16px,.48px)}to{transform:translate(-.12px,-.49px)}}
        @keyframes qr{from{transform:translate(.12px,-.49px)}to{transform:translate(-.16px,.48px)}}
        @media (prefers-reduced-motion:reduce){.q *{animation:none!important}}
      `}</style>
      <svg className="q" viewBox="0 0 24 24" aria-hidden="true">
        <path d="M12 3v18M7 21h10" />
        <path className="b" d="M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2" />
        <path className="l" d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
        <path className="r" d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z" />
      </svg>
      {caption && (
        <p className="mt-3 text-sm font-medium text-[#14213D]/75 dark:text-[#E8ECF5]/80 text-center">
          {caption}
        </p>
      )}
    </div>
  );
}
