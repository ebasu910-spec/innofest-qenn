import type {Transition, Variants} from 'motion/react';

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const;

export const SECTION_TRANSITION: Transition = {
  duration: 0.6,
  ease: MOTION_EASE,
};

export const INTERACTION_TRANSITION: Transition = {
  duration: 0.2,
  ease: MOTION_EASE,
};

export const DRAWER_SPRING: Transition = {
  type: 'spring',
  stiffness: 300,
  damping: 30,
};

export const sectionRevealProps = {
  initial: {opacity: 0, y: 20},
  whileInView: {opacity: 1, y: 0},
  viewport: {once: true, margin: '-80px'},
  transition: SECTION_TRANSITION,
} as const;

export const heroStaggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.1,
    },
  },
};

export const heroStaggerItem: Variants = {
  hidden: {opacity: 0, y: 18},
  visible: {
    opacity: 1,
    y: 0,
    transition: {duration: 0.55, ease: MOTION_EASE},
  },
};

export const cardStaggerContainer: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: 0.06,
    },
  },
};

export const cardStaggerItem: Variants = {
  hidden: {opacity: 0, y: 16},
  visible: {
    opacity: 1,
    y: 0,
    transition: {duration: 0.45, ease: MOTION_EASE},
  },
};

export const cardHoverProps = {
  whileHover: {y: -4},
  whileTap: {scale: 0.99},
  transition: {duration: 0.25, ease: MOTION_EASE},
} as const;

export const buttonTapProps = {
  whileHover: {scale: 1.02},
  whileTap: {scale: 0.98},
  transition: INTERACTION_TRANSITION,
} as const;

export const messageAppearProps = {
  initial: {opacity: 0, y: 8},
  animate: {opacity: 1, y: 0},
  transition: INTERACTION_TRANSITION,
} as const;

export const pageFadeProps = {
  initial: {opacity: 0},
  animate: {opacity: 1},
  exit: {opacity: 0},
  transition: INTERACTION_TRANSITION,
} as const;
