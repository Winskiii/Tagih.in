'use client';

import React from 'react';
import {
  motion,
  useReducedMotion,
  type Transition,
} from 'motion/react';
import { cn } from '@/lib/utils';

export type GlowEffectProps = {
  className?: string;
  style?: React.CSSProperties;
  colors?: string[];
  mode?:
    | 'rotate'
    | 'pulse'
    | 'breathe'
    | 'colorShift'
    | 'flowHorizontal'
    | 'static';
  blur?:
    | number
    | 'softest'
    | 'soft'
    | 'medium'
    | 'strong'
    | 'stronger'
    | 'strongest'
    | 'none';
  transition?: Transition;
  scale?: number;
  duration?: number;
};

export function GlowEffect({
  className,
  style,
  colors = ['#FF5733', '#33FF57', '#3357FF', '#F1C40F'],
  mode = 'rotate',
  blur = 'medium',
  transition,
  scale = 1,
  duration = 5,
}: GlowEffectProps) {
  const shouldReduceMotion = useReducedMotion();

  const BASE_TRANSITION: Transition = {
    repeat: Infinity,
    duration,
    ease: 'linear',
  };

  const animations = {
    rotate: {
      background: [
        `conic-gradient(from 0deg at 50% 50%, ${colors.join(', ')}, ${colors[0]})`,
        `conic-gradient(from 360deg at 50% 50%, ${colors.join(', ')}, ${colors[0]})`,
      ],
      transition: transition ?? BASE_TRANSITION,
    },
    pulse: {
      background: colors.map(
        (color) =>
          `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
      ),
      scale: [1 * scale, 1.1 * scale, 1 * scale],
      opacity: [0.5, 0.85, 0.5],
      transition: transition ?? {
        ...BASE_TRANSITION,
        repeatType: 'mirror' as const,
      },
    },
    breathe: {
      background: colors.map(
        (color) =>
          `radial-gradient(circle at 50% 50%, ${color} 0%, transparent 100%)`
      ),
      scale: [1 * scale, 1.05 * scale, 1 * scale],
      transition: transition ?? {
        ...BASE_TRANSITION,
        repeatType: 'mirror' as const,
      },
    },
    colorShift: {
      background: colors.map((color, index) => {
        const nextColor = colors[(index + 1) % colors.length];
        const thirdColor = colors[(index + 2) % colors.length];
        return `conic-gradient(from ${Math.round((index / colors.length) * 360)}deg at 50% 50%, ${color} 0%, ${nextColor} 50%, ${thirdColor} 100%)`;
      }),
      transition: transition ?? {
        ...BASE_TRANSITION,
        repeatType: 'mirror' as const,
      },
    },
    flowHorizontal: {
      background: colors.map((color, index) => {
        const nextColor = colors[(index + 1) % colors.length];
        return `linear-gradient(to right, ${color}, ${nextColor})`;
      }),
      transition: transition ?? {
        ...BASE_TRANSITION,
        repeatType: 'mirror' as const,
      },
    },
    static: {
      background: `linear-gradient(to right, ${colors.join(', ')})`,
    },
  };

  const getBlurClass = (blurVal: GlowEffectProps['blur']) => {
    if (typeof blurVal === 'number') {
      return `blur-[${blurVal}px]`;
    }

    const presets = {
      softest: 'blur-xs',
      soft: 'blur-sm',
      medium: 'blur-md',
      strong: 'blur-lg',
      stronger: 'blur-xl',
      strongest: 'blur-2xl',
      none: 'blur-none',
    };

    return presets[blurVal as keyof typeof presets] ?? 'blur-md';
  };

  return (
    <motion.div
      aria-hidden="true"
      style={
        {
          ...style,
          '--scale': scale,
          willChange: 'transform',
          backfaceVisibility: 'hidden',
        } as React.CSSProperties
      }
      animate={shouldReduceMotion ? animations.static : animations[mode]}
      className={cn(
        'steep-no-print pointer-events-none absolute inset-0 h-full w-full',
        'scale-[var(--scale)] transform-gpu',
        getBlurClass(blur),
        className
      )}
    />
  );
}

export default GlowEffect;
