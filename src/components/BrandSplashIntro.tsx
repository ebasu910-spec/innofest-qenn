import {useEffect, useState} from 'react';
import {AnimatePresence, motion, useReducedMotion} from 'motion/react';
import {BRAND_CONFIG} from '../lib/brand.config.ts';
import {useI18n} from '../context/I18nContext.tsx';
import {MOTION_EASE} from '../lib/motion.ts';

const SPLASH_KEY = 'qalqan_splash_seen';

function shouldShowInitialSplash(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return false;
    if (window.sessionStorage.getItem(SPLASH_KEY) === '1') return false;
    return true;
  } catch {
    return false;
  }
}

export function BrandSplashIntro() {
  const prefersReducedMotion = useReducedMotion();
  const {language} = useI18n();
  const [visible, setVisible] = useState<boolean>(() => shouldShowInitialSplash());

  useEffect(() => {
    if (!visible) return;
    if (prefersReducedMotion) {
      setVisible(false);
      return;
    }
    try {
      window.sessionStorage.setItem(SPLASH_KEY, '1');
    } catch {
      // ignore storage failure
    }
    const timer = window.setTimeout(() => {
      setVisible(false);
    }, 1050);
    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion]);

  if (prefersReducedMotion) return null;

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="qalqan-splash"
          initial={{opacity: 1}}
          animate={{opacity: 1}}
          exit={{opacity: 0, transition: {duration: 0.35, ease: MOTION_EASE}}}
          aria-hidden="true"
          onClick={() => setVisible(false)}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#F7F8FA] to-[#FBF7EC] dark:from-[#0F1623] dark:to-[#141E30] select-none cursor-pointer"
        >
          <div className="relative flex flex-col items-center gap-4">
            {/* Shield emblem stroke-draw + fill reveal over 0.8s */}
            <div className="relative w-24 h-24">
              <svg
                viewBox="0 0 200 216"
                fill="none"
                className="w-full h-full"
              >
                {/* Outer shield left */}
                <motion.path
                  d="M26 42 C42 39 56 36 70 30 L70 118 L58 133 L58 45 C50 48 44 50 38 51 C40 118 59 164 100 192 L100 206 C48 174 26 120 26 42 Z"
                  className="stroke-[#121C36] dark:stroke-[#E2E8F0]"
                  strokeWidth={2.5}
                  strokeLinejoin="round"
                  initial={{pathLength: 0, fillOpacity: 0}}
                  animate={{pathLength: 1, fillOpacity: 1}}
                  transition={{duration: 0.72, ease: MOTION_EASE}}
                  style={{fill: 'currentColor'}}
                />
                {/* Navy diagonal */}
                <motion.path
                  d="M101 12 C117 20 131 27 145 33 L60 144 L51 134 L126 37 L101 25 Z"
                  className="stroke-[#121C36] dark:stroke-[#E2E8F0] fill-[#121C36] dark:fill-[#E2E8F0]"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  initial={{pathLength: 0, fillOpacity: 0}}
                  animate={{pathLength: 1, fillOpacity: 1}}
                  transition={{duration: 0.72, delay: 0.08, ease: MOTION_EASE}}
                />
                {/* Royal blue strokes */}
                <motion.path
                  d="M83 22 L97 12 L97 78 L83 96 Z"
                  className="stroke-[#244ED4] dark:stroke-[#60A5FA] fill-[#244ED4] dark:fill-[#60A5FA]"
                  strokeWidth={2}
                  initial={{pathLength: 0, fillOpacity: 0}}
                  animate={{pathLength: 1, fillOpacity: 1}}
                  transition={{duration: 0.65, delay: 0.12, ease: MOTION_EASE}}
                />
                <motion.path
                  d="M174 42 C174 120 152 174 100 206 L100 192 C141 164 160 118 162 51 C156 50 150 48 143 45 L151 35 C160 38 167 40 174 42 Z"
                  className="stroke-[#244ED4] dark:stroke-[#60A5FA] fill-[#244ED4] dark:fill-[#60A5FA]"
                  strokeWidth={2}
                  strokeLinejoin="round"
                  initial={{pathLength: 0, fillOpacity: 0}}
                  animate={{pathLength: 1, fillOpacity: 1}}
                  transition={{duration: 0.72, delay: 0.08, ease: MOTION_EASE}}
                />
                <motion.path
                  d="M113 91 L153 140 L146 151 L104 101 Z"
                  className="stroke-[#244ED4] dark:stroke-[#60A5FA] fill-[#244ED4] dark:fill-[#60A5FA]"
                  strokeWidth={2}
                  initial={{pathLength: 0, fillOpacity: 0}}
                  animate={{pathLength: 1, fillOpacity: 1}}
                  transition={{duration: 0.6, delay: 0.18, ease: MOTION_EASE}}
                />
                <motion.path
                  d="M100 109 L140 159 L132 169 L100 129 L86 146 L86 178 L73 167 L73 140 Z"
                  className="stroke-[#244ED4] dark:stroke-[#60A5FA] fill-[#244ED4] dark:fill-[#60A5FA]"
                  strokeWidth={2}
                  initial={{pathLength: 0, fillOpacity: 0}}
                  animate={{pathLength: 1, fillOpacity: 1}}
                  transition={{duration: 0.65, delay: 0.18, ease: MOTION_EASE}}
                />
                {/* Gold accents */}
                {[
                  'M53 54 L44 57 C46 84 49 102 55 114',
                  'M101 51 L101 33 L117 41',
                  'M145 55 L155 58 C153 86 149 104 143 118',
                  'M88 164 L100 177 L115 161',
                ].map((d, i) => (
                  <motion.path
                    key={i}
                    d={d}
                    fill="none"
                    className="stroke-[#D28429] dark:stroke-[#F5B301]"
                    strokeWidth={3.8}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    initial={{pathLength: 0, opacity: 0}}
                    animate={{pathLength: 1, opacity: 1}}
                    transition={{duration: 0.5, delay: 0.3 + i * 0.05, ease: MOTION_EASE}}
                  />
                ))}
              </svg>
            </div>

            <motion.div
              initial={{opacity: 0, y: 6}}
              animate={{opacity: 1, y: 0}}
              transition={{duration: 0.45, delay: 0.25, ease: MOTION_EASE}}
              className="text-center space-y-1"
            >
              <div className="text-2xl font-bold tracking-[0.08em] text-[#121C36] dark:text-[#F3F4F6]">
                {BRAND_CONFIG.name}
              </div>
              <div className="text-xs font-medium tracking-[0.06em] uppercase text-[#244ED4] dark:text-[#93C5FD]">
                {language === 'kk' ? BRAND_CONFIG.tagline.kk : BRAND_CONFIG.tagline.ru}
              </div>
            </motion.div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
