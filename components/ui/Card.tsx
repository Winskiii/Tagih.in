'use client';

import * as React from 'react';
import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from 'motion/react';
import { cn } from '@/lib/utils';

export type CardVariant = 'neutral' | 'peach' | 'artifact' | 'paper' | 'small';
export type CardPadding = 'none' | 'sm' | 'md' | 'lg' | 'xl';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: CardVariant;
  padding?: CardPadding;
  /** Disable subtle 3D hover tilt if needed on specific containers. */
  disableTilt?: boolean;
  /** Override maximum tilt angle in degrees. */
  tiltFactor?: number;
}

const variantClasses: Record<CardVariant, string> = {
  neutral: 'bg-[#f2f2f3] text-[#17191c] rounded-[24px]',
  peach: 'bg-[#fbe1d1] text-[#5d2a1a] rounded-[24px]',
  artifact:
    'bg-white text-[#17191c] rounded-[20px] shadow-[var(--shadow-subtle-3)]',
  paper: 'bg-white text-[#17191c] rounded-[24px] border border-[#ececec]',
  small: 'bg-[#f2f2f3] text-[#17191c] rounded-[16px]',
};

const paddingClasses: Record<CardPadding, string> = {
  none: 'p-0',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
  xl: 'p-8 sm:p-10',
};

const SPRING_OPTIONS = { stiffness: 280, damping: 26, mass: 0.55 };

export const Card = React.forwardRef<HTMLDivElement, CardProps>(
  (
    {
      className,
      variant = 'neutral',
      padding = 'md',
      disableTilt = false,
      tiltFactor,
      style,
      onMouseMove,
      onMouseLeave,
      ...props
    },
    forwardedRef
  ) => {
    const innerRef = React.useRef<HTMLDivElement | null>(null);
    const shouldReduceMotion = useReducedMotion();

    const setRefs = React.useCallback(
      (node: HTMLDivElement | null) => {
        innerRef.current = node;
        if (typeof forwardedRef === 'function') {
          forwardedRef(node);
        } else if (forwardedRef) {
          forwardedRef.current = node;
        }
      },
      [forwardedRef]
    );

    const factor =
      tiltFactor ??
      (variant === 'artifact' || variant === 'small' || variant === 'peach'
        ? 4.5
        : 2.5);

    const x = useMotionValue(0);
    const y = useMotionValue(0);

    const xSpring = useSpring(x, SPRING_OPTIONS);
    const ySpring = useSpring(y, SPRING_OPTIONS);

    const rotateX = useTransform(ySpring, [-0.5, 0.5], [factor, -factor]);
    const rotateY = useTransform(xSpring, [-0.5, 0.5], [-factor, factor]);
    const transform = useMotionTemplate`perspective(1100px) rotateX(${rotateX}deg) rotateY(${rotateY}deg)`;

    const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
      onMouseMove?.(e);
      if (disableTilt || shouldReduceMotion) return;
      const el = innerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return;
      const xPos = Math.max(-0.5, Math.min(0.5, (e.clientX - rect.left) / rect.width - 0.5));
      const yPos = Math.max(-0.5, Math.min(0.5, (e.clientY - rect.top) / rect.height - 0.5));
      x.set(xPos);
      y.set(yPos);
    };

    const handleMouseLeave = (e: React.MouseEvent<HTMLDivElement>) => {
      onMouseLeave?.(e);
      if (disableTilt || shouldReduceMotion) return;
      x.set(0);
      y.set(0);
    };

    if (disableTilt || shouldReduceMotion) {
      return (
        <div
          ref={setRefs}
          style={style}
          onMouseMove={onMouseMove}
          onMouseLeave={onMouseLeave}
          className={cn(
            variantClasses[variant],
            paddingClasses[padding],
            className
          )}
          {...props}
        />
      );
    }

    const {
      onDrag: _onDrag,
      onDragStart: _onDragStart,
      onDragEnd: _onDragEnd,
      onAnimationStart: _onAnimationStart,
      ...motionSafeProps
    } = props;
    void _onDrag;
    void _onDragStart;
    void _onDragEnd;
    void _onAnimationStart;

    return (
      <motion.div
        ref={setRefs}
        style={{
          ...style,
          transform,
          willChange: 'transform',
        }}
        onMouseMove={handleMouseMove}
        onMouseLeave={handleMouseLeave}
        className={cn(
          'transform-gpu',
          variantClasses[variant],
          paddingClasses[padding],
          className
        )}
        {...motionSafeProps}
      />
    );
  }
);

Card.displayName = 'Card';

export function CategoryTag({
  className,
  ...props
}: React.HTMLAttributes<HTMLSpanElement>) {
  return (
    <span
      className={cn(
        'inline-block text-[14px] font-normal leading-[1.4] text-[#979799]',
        className
      )}
      {...props}
    />
  );
}
