import {useId} from 'react';
import {useI18n} from '../context/I18nContext.tsx';

interface VerifiedSealStampProps {
  size?: 'sm' | 'md';
  className?: string;
}

export function VerifiedSealStamp({size = 'sm', className = ''}: VerifiedSealStampProps) {
  const {language} = useI18n();
  const uid = useId().replace(/:/g, '');
  const isKk = language === 'kk';
  const label = isKk ? 'ҚАЛҚАН • ТЕКСЕРІЛГЕН •' : 'ҚАЛҚАН • ПРОВЕРЕНО •';
  const dim = size === 'md' ? 76 : 58;
  const arcTopId = `seal-top-${uid}`;
  const arcBottomId = `seal-bot-${uid}`;

  return (
    <div
      className={`inline-flex items-center justify-center select-none shrink-0 ${className}`}
      title={isKk ? 'Қалқан: құжаттар тексерілген' : 'Қалқан: документы проверены'}
    >
      <svg
        width={dim}
        height={dim}
        viewBox="0 0 100 100"
        fill="none"
        className="text-[#B8860B] dark:text-[#F5B301]"
      >
        <defs>
          <path id={arcTopId} d="M 14,50 A 36,36 0 1,1 86,50" />
          <path id={arcBottomId} d="M 86,50 A 36,36 0 1,1 14,50" />
        </defs>
        <circle cx="50" cy="50" r="46" stroke="currentColor" strokeWidth="1.6" strokeOpacity="0.65" />
        <circle cx="50" cy="50" r="41" stroke="currentColor" strokeWidth="0.9" strokeDasharray="2 2" strokeOpacity="0.55" />
        <circle cx="50" cy="50" r="26" stroke="currentColor" strokeWidth="1.1" strokeOpacity="0.6" />

        <text fill="currentColor" fontSize="8.2" fontWeight="700" letterSpacing="1.1">
          <textPath href={`#${arcTopId}`} startOffset="50%" textAnchor="middle">
            {label}
          </textPath>
        </text>
        <text fill="currentColor" fontSize="7.4" fontWeight="600" letterSpacing="1.2">
          <textPath href={`#${arcBottomId}`} startOffset="50%" textAnchor="middle">
            {isKk ? 'ТІЗІЛІМ ҚР' : 'РЕЕСТР РК'}
          </textPath>
        </text>

        {/* Inner minimalist shield & checkmark */}
        <path
          d="M50 34 C55 36.5 60 38 64 39 C64 51 59 59 50 64 C41 59 36 51 36 39 C40 38 45 36.5 50 34 Z"
          fill="currentColor"
          fillOpacity="0.12"
          stroke="currentColor"
          strokeWidth="1.4"
        />
        <path
          d="M44.5 49 L48.5 53 L56 44.5"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </div>
  );
}
