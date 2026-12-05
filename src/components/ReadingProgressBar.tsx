import {motion, useReducedMotion, useScroll, useSpring} from 'motion/react';

export function ReadingProgressBar() {
  const {scrollYProgress} = useScroll();
  const prefersReducedMotion = useReducedMotion();
  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 220,
    damping: 32,
    restDelta: 0.001,
  });

  if (prefersReducedMotion) return null;

  return (
    <div
      className="fixed top-0 left-0 right-0 z-50 h-1 bg-transparent pointer-events-none"
      aria-hidden="true"
    >
      <motion.div
        className="h-full bg-[#B8860B] dark:bg-[#F5B301] origin-left"
        style={{scaleX: smoothProgress}}
      />
    </div>
  );
}
