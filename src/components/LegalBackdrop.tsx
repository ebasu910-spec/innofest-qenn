import {useId} from 'react';
import {BRAND_CONFIG} from '../lib/brand.config.ts';

interface LegalBackdropProps {
  watermarkText?: string;
  showColonnade?: boolean;
  showBottomOrnament?: boolean;
  photoUrl?: string;
}

export function LegalBackdrop({
  watermarkText = '§',
  showColonnade = true,
  showBottomOrnament = true,
  photoUrl = BRAND_CONFIG.heroBackgroundPhoto,
}: LegalBackdropProps) {
  const uid = useId().replace(/:/g, '');
  const grainId = `paper-grain-${uid}`;
  const hasPhoto = Boolean(photoUrl && photoUrl.trim().length > 0);

  return (
    <div aria-hidden="true" className="absolute inset-0 overflow-hidden pointer-events-none select-none">
      {/* Layer 1: Warm light gradient (#F7F8FA -> #FBF7EC) or dark navy gradient */}
      <div className="absolute inset-0 bg-gradient-to-br from-[#F7F8FA] via-[#FAF9F4] to-[#FBF7EC] dark:from-[#0F1623] dark:via-[#121A2B] dark:to-[#141E30]" />

      {/* Optional Photo Layer with dark navy 88% overlay when configured */}
      {hasPhoto && (
        <>
          <img
            src={photoUrl}
            alt=""
            className="absolute inset-0 w-full h-full object-cover blur-[2px]"
          />
          <div className="absolute inset-0 bg-[#14213D]/[0.88]" />
        </>
      )}

      {/* Layer 2: Fine-line classical colonnade architectural drawing on right (6-8% opacity) */}
      {showColonnade && (
        <svg
          viewBox="0 0 800 540"
          fill="none"
          className={`absolute right-0 top-0 h-full w-auto max-w-[68%] opacity-[0.07] dark:opacity-[0.06] ${
            hasPhoto ? 'text-white' : 'text-[#14213D] dark:text-[#CBD5E1]'
          }`}
        >
          <g stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
            <polygon points="220,126 485,36 750,126" />
            <polygon points="256,119 485,48 714,119" strokeOpacity="0.65" />
            <rect x="234" y="126" width="502" height="16" />
            <rect x="242" y="142" width="486" height="9" strokeOpacity="0.7" />
            {[270, 366, 464, 562, 660].map((x) => (
              <g key={x}>
                <rect x={x} y="151" width="38" height="290" />
                <line x1={x + 9} y1="158" x2={x + 9} y2="435" strokeOpacity="0.6" />
                <line x1={x + 19} y1="158" x2={x + 19} y2="435" strokeOpacity="0.6" />
                <line x1={x + 29} y1="158" x2={x + 29} y2="435" strokeOpacity="0.6" />
                <rect x={x - 5} y="441" width="48" height="11" />
              </g>
            ))}
            <rect x="238" y="452" width="494" height="14" />
            <rect x="220" y="466" width="530" height="15" />
          </g>
        </svg>
      )}

      {/* Layer 3: Subtle large § or Article number behind heading (3-4% opacity) */}
      {watermarkText && (
        <div
          className={`absolute left-4 sm:left-10 -top-4 sm:-top-6 font-serif font-bold leading-none opacity-[0.038] dark:opacity-[0.045] ${
            watermarkText.length > 2 ? 'text-[130px] sm:text-[180px]' : 'text-[220px] sm:text-[280px]'
          } ${hasPhoto ? 'text-white' : 'text-[#14213D] dark:text-[#F5B301]'}`}
        >
          {watermarkText}
        </div>
      )}

      {/* Layer 4: Fine-line Kazakh «қошқар мүйіз» ornament along the bottom edge (<= 6% opacity) */}
      {showBottomOrnament && (
        <svg
          viewBox="0 0 1200 26"
          preserveAspectRatio="none"
          fill="none"
          className="absolute bottom-0 left-0 right-0 w-full h-5 text-[#B8860B] opacity-[0.06]"
        >
          <pattern id={`koshkar-${uid}`} width="120" height="26" patternUnits="userSpaceOnUse">
            <line x1="0" y1="24" x2="120" y2="24" stroke="currentColor" strokeWidth="1" />
            <path
              d="M12 20 C20 6 36 6 42 18 C46 10 56 10 60 18 C64 10 74 10 78 18 C84 6 100 6 108 20"
              stroke="currentColor"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
            <circle cx="60" cy="18" r="1.6" fill="currentColor" />
          </pattern>
          <rect x="0" y="0" width="1200" height="26" fill={`url(#koshkar-${uid})`} />
        </svg>
      )}

      {/* Layer 5: Subtle archival paper grain texture (2-3% opacity, static) */}
      <svg className="absolute inset-0 w-full h-full opacity-[0.028] dark:opacity-[0.022]" aria-hidden="true">
        <filter id={grainId}>
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="2" seed="11" />
          <feColorMatrix type="saturate" values="0" />
        </filter>
        <rect width="100%" height="100%" filter={`url(#${grainId})`} />
      </svg>
    </div>
  );
}
