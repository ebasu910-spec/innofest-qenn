import type {ReactNode} from 'react';

interface EmptyStateIllustrationProps {
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyStateIllustration({
  title,
  description,
  action,
  className = '',
}: EmptyStateIllustrationProps) {
  return (
    <div
      className={`rounded-2xl bg-white dark:bg-[#161F30] border border-[#14213D]/10 dark:border-white/10 p-8 sm:p-10 text-center flex flex-col items-center justify-center space-y-3 ${className}`}
    >
      {/* Minimalist shield + subtle scales line illustration */}
      <svg
        width="72"
        height="72"
        viewBox="0 0 72 72"
        fill="none"
        className="text-[#14213D] dark:text-[#F3F4F6] opacity-75"
        aria-hidden="true"
      >
        <path
          d="M36 9C45 14 54 16.5 60 18C60 39 51 54 36 63C21 54 12 39 12 18C18 16.5 27 14 36 9Z"
          stroke="currentColor"
          strokeWidth="1.6"
          fill="currentColor"
          fillOpacity="0.03"
        />
        <line x1="36" y1="22" x2="36" y2="48" stroke="#B8860B" strokeWidth="1.6" strokeLinecap="round" />
        <line x1="28" y1="48" x2="44" y2="48" stroke="#B8860B" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M23 28C28 25 32 25 36 27C40 25 44 25 49 28" stroke="#B8860B" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M23 28L19.5 36H26.5L23 28Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
        <path d="M49 28L45.5 36H52.5L49 28Z" stroke="currentColor" strokeWidth="1.3" strokeLinejoin="round" />
      </svg>

      <h3 className="text-base font-semibold text-[#14213D] dark:text-[#F3F4F6]">{title}</h3>
      {description && (
        <p className="text-sm text-[#14213D]/70 dark:text-[#F3F4F6]/70 max-w-md leading-relaxed">
          {description}
        </p>
      )}
      {action && <div className="pt-1">{action}</div>}
    </div>
  );
}
