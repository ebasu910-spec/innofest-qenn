interface SituationIconProps {
  slug: string;
  className?: string;
}

export function SituationIcon({slug, className = 'w-9 h-9'}: SituationIconProps) {
  switch (slug) {
    case 'labor-salary':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="4" y="10" width="28" height="20" rx="4" stroke="#244ED4" strokeWidth="1.7" fill="#244ED4" fillOpacity="0.06" />
          <path d="M13 10V7.5C13 6.4 13.9 5.5 15 5.5H21C22.1 5.5 23 6.4 23 7.5V10" stroke="#244ED4" strokeWidth="1.7" />
          <path d="M4 17.5H32" stroke="#B8860B" strokeWidth="1.7" />
          <rect x="15" y="15.5" width="6" height="4" rx="1" fill="#B8860B" />
        </svg>
      );

    case 'family-alimony':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <circle cx="13" cy="12" r="4" stroke="#244ED4" strokeWidth="1.7" fill="#244ED4" fillOpacity="0.07" />
          <circle cx="23.5" cy="13" r="3.2" stroke="#B8860B" strokeWidth="1.7" fill="#B8860B" fillOpacity="0.1" />
          <path d="M5.5 28C5.5 22.8 8.9 19.5 13 19.5C17.1 19.5 20.5 22.8 20.5 28" stroke="#244ED4" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M20 27.5C20.5 23.8 22.4 21 25 21C27.9 21 30.2 23.7 30.5 27.5" stroke="#B8860B" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    case 'housing-utilities':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M5 16L18 6L31 16" stroke="#244ED4" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M8.5 14V29H27.5V14" stroke="#244ED4" strokeWidth="1.7" fill="#244ED4" fillOpacity="0.05" strokeLinejoin="round" />
          <rect x="14.5" y="19" width="7" height="10" rx="1" stroke="#B8860B" strokeWidth="1.7" fill="#B8860B" fillOpacity="0.12" />
        </svg>
      );

    case 'police-detention':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path
            d="M18 4.5C22.5 7 27 8.5 30 9.2C30 20 25.5 27.5 18 31.5C10.5 27.5 6 20 6 9.2C9 8.5 13.5 7 18 4.5Z"
            stroke="#244ED4"
            strokeWidth="1.7"
            fill="#244ED4"
            fillOpacity="0.06"
          />
          <path d="M18 11V24" stroke="#B8860B" strokeWidth="1.7" strokeLinecap="round" />
          <path d="M12.5 15H23.5" stroke="#B8860B" strokeWidth="1.7" strokeLinecap="round" />
          <circle cx="18" cy="11" r="1.6" fill="#B8860B" />
        </svg>
      );

    case 'consumer-protection':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M7 11H29L27 29H9L7 11Z" stroke="#244ED4" strokeWidth="1.7" fill="#244ED4" fillOpacity="0.06" strokeLinejoin="round" />
          <path d="M13 11V8.5C13 6.3 15 4.5 18 4.5C21 4.5 23 6.3 23 8.5V11" stroke="#244ED4" strokeWidth="1.7" />
          <path d="M13.5 20L16.5 23L23 16.5" stroke="#B8860B" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );

    case 'traffic-fines':
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <rect x="6" y="13" width="24" height="12" rx="3.5" stroke="#244ED4" strokeWidth="1.7" fill="#244ED4" fillOpacity="0.06" />
          <path d="M9.5 13L12 7.5H24L26.5 13" stroke="#244ED4" strokeWidth="1.7" strokeLinejoin="round" />
          <circle cx="11.5" cy="25.5" r="3" stroke="#B8860B" strokeWidth="1.7" fill="#FFFFFF" />
          <circle cx="24.5" cy="25.5" r="3" stroke="#B8860B" strokeWidth="1.7" fill="#FFFFFF" />
          <line x1="14" y1="18" x2="22" y2="18" stroke="#B8860B" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );

    default:
      return (
        <svg viewBox="0 0 36 36" fill="none" className={className} aria-hidden="true">
          <path d="M8 6H22L28 12V30H8V6Z" stroke="#244ED4" strokeWidth="1.7" fill="#244ED4" fillOpacity="0.06" strokeLinejoin="round" />
          <path d="M22 6V12H28" stroke="#244ED4" strokeWidth="1.7" strokeLinejoin="round" />
          <line x1="12" y1="17" x2="24" y2="17" stroke="#B8860B" strokeWidth="1.7" strokeLinecap="round" />
          <line x1="12" y1="22" x2="20" y2="22" stroke="#B8860B" strokeWidth="1.7" strokeLinecap="round" />
        </svg>
      );
  }
}
