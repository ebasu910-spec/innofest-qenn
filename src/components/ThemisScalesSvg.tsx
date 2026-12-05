export function ThemisScalesSvg({
  caption,
}: {
  caption: string;
  heroVariant?: boolean;
}) {
  // Subtle minimalist watermark variant for empty chat (BotPage) & 404
  return (
    <div
      className="pointer-events-none select-none flex flex-col items-center justify-center text-[#14213D] dark:text-[#E8ECF5] opacity-[0.18]"
      aria-hidden="true"
    >
      <svg width="200" height="200" viewBox="0 0 400 400" fill="none">
        <ellipse cx="200" cy="352" rx="92" ry="7" fill="currentColor" opacity="0.12" />
        <path d="M200 98 V330" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M135 340 H265" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="200" cy="76" r="6" fill="#B8860B" />
        <path d="M80 90 H320" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        <circle cx="200" cy="90" r="9" fill="#B8860B" />
        <path d="M80 90 L40 230 M80 90 L120 230" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M30 230 L130 230 A50 28 0 0 1 30 230 Z" fill="#B8860B" stroke="#B8860B" strokeWidth="3" strokeLinejoin="round" />
        <path d="M320 90 L280 230 M320 90 L360 230" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        <path d="M270 230 L370 230 A50 28 0 0 1 270 230 Z" fill="#B8860B" stroke="#B8860B" strokeWidth="3" strokeLinejoin="round" />
      </svg>
      <p className="mt-1 text-sm font-medium text-center">{caption}</p>
    </div>
  );
}
