import {useId} from 'react';

interface StarRatingProps {
  rating: number;
  max?: number;
  size?: number;
  showValue?: boolean;
  muted?: boolean;
  interactive?: boolean;
  onChange?: (val: number) => void;
}

export function StarRating({
  rating,
  max = 5,
  size = 18,
  showValue = true,
  muted = false,
  interactive = false,
  onChange,
}: StarRatingProps) {
  const uid = useId();
  const clamped = Math.max(0, Math.min(max, rating));

  return (
    <div
      className="inline-flex items-center gap-1.5"
      aria-label={muted ? 'Новый на платформе' : `Рейтинг ${clamped.toFixed(1)} из ${max}`}
    >
      <div className="inline-flex items-center gap-0.5">
        {Array.from({length: max}).map((_, idx) => {
          const fillRatio = muted ? 0 : Math.max(0, Math.min(1, clamped - idx));
          const gradId = `${uid}-star-${idx}`;
          const pct = Math.round(fillRatio * 100);

          const starSvg = (
            <svg
              width={size}
              height={size}
              viewBox="0 0 24 24"
              className="shrink-0"
              aria-hidden="true"
            >
              {!muted && (
                <defs>
                  <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset={`${pct}%`} stopColor="#F5B301" />
                    <stop offset={`${pct}%`} stopColor="#9CA3AF" />
                  </linearGradient>
                </defs>
              )}
              <path
                fill={muted ? '#9CA3AF' : `url(#${gradId})`}
                fillOpacity={muted ? 0.45 : 1}
                d="M12 2.4l2.92 6.08 6.68.92-4.88 4.68 1.2 6.62L12 17.52 6.08 20.7l1.2-6.62L2.4 9.4l6.68-.92L12 2.4z"
              />
            </svg>
          );

          if (interactive && onChange) {
            return (
              <button
                key={idx}
                type="button"
                onClick={() => onChange(idx + 1)}
                className="p-0.5 rounded hover:scale-110 transition-transform cursor-pointer min-h-[32px] min-w-[28px] inline-flex items-center justify-center"
                aria-label={`${idx + 1}`}
              >
                {starSvg}
              </button>
            );
          }

          return <span key={idx}>{starSvg}</span>;
        })}
      </div>
      {showValue && !muted && (
        <span className="text-sm font-semibold text-[#14213D] dark:text-[#F3F4F6] tabular-nums">
          {clamped.toFixed(1)}
        </span>
      )}
    </div>
  );
}
