import React, { useRef, useState } from 'react';
import { motion } from 'framer-motion';
import { cn } from '../../lib/utils';

/**
 * Aceternity-inspired SpotlightCard with mouse-tracked Signal Red / Moonlit Silver radial glow.
 */
export function SpotlightCard({
  children,
  className,
  spotlightColor = 'rgba(230, 57, 70, 0.16)',
}: {
  children: React.ReactNode;
  className?: string;
  spotlightColor?: string;
}) {
  const divRef = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState({ x: 0, y: 0 });
  const [opacity, setOpacity] = useState(0);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!divRef.current) return;
    const rect = divRef.current.getBoundingClientRect();
    setPosition({ x: e.clientX - rect.left, y: e.clientY - rect.top });
  };

  return (
    <div
      ref={divRef}
      onMouseMove={handleMouseMove}
      onMouseEnter={() => setOpacity(1)}
      onMouseLeave={() => setOpacity(0)}
      className={cn(
        'relative overflow-hidden rounded-xl border border-[#3A3A3A] bg-[#2A2A2A] p-5 sm:p-6 transition-colors hover:border-[#E63946]/50',
        className,
      )}
    >
      <div
        className="pointer-events-none absolute -inset-px transition-opacity duration-300"
        style={{
          opacity,
          background: `radial-gradient(420px circle at ${position.x}px ${position.y}px, ${spotlightColor}, transparent 60%)`,
        }}
      />
      <div className="relative z-10">{children}</div>
    </div>
  );
}

/**
 * Aceternity-inspired animated BackgroundBeams / Grid backdrop for Hero sections.
 */
export function BackgroundBeams({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden [mask-image:radial-gradient(ellipse_at_center,white,transparent_75%)]',
        className,
      )}
    >
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'linear-gradient(to right, #3A3A3A 1px, transparent 1px), linear-gradient(to bottom, #3A3A3A 1px, transparent 1px)',
          backgroundSize: '44px 44px',
        }}
      />
      <motion.div
        animate={{ opacity: [0.25, 0.5, 0.25], scale: [1, 1.06, 1] }}
        transition={{ duration: 7, repeat: Infinity, ease: 'easeInOut' }}
        className="absolute -top-32 left-1/2 h-96 w-[38rem] -translate-x-1/2 rounded-full bg-[#E63946]/20 blur-[110px]"
      />
    </div>
  );
}

/**
 * Aceternity-inspired responsive BentoGrid & BentoGridItem.
 */
export function BentoGrid({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div
      className={cn(
        'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 auto-rows-[minmax(160px,auto)]',
        className,
      )}
    >
      {children}
    </div>
  );
}

export function BentoGridItem({
  className,
  title,
  description,
  icon,
}: {
  className?: string;
  title: string;
  description: string;
  icon?: React.ReactNode;
}) {
  return (
    <SpotlightCard className={cn('flex flex-col justify-between gap-3', className)}>
      <div className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-[#3E3E3E] bg-[#1E1E1E] text-[#E63946]">
        {icon}
      </div>
      <div>
        <h3 className="text-base font-semibold text-white">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-[#A0A0A0]">{description}</p>
      </div>
    </SpotlightCard>
  );
}

/**
 * Aceternity-inspired MovingBorder pill / badge wrapper.
 */
export function MovingBorderPill({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        'relative inline-flex overflow-hidden rounded-full p-[1px]',
        className,
      )}
    >
      <motion.span
        animate={{ rotate: 360 }}
        transition={{ duration: 4, repeat: Infinity, ease: 'linear' }}
        className="absolute inset-[-1000%] bg-[conic-gradient(from_90deg_at_50%_50%,#2A2A2A_0%,#E63946_50%,#C0C0C0_100%)]"
      />
      <span className="relative inline-flex items-center gap-2 rounded-full bg-[#1E1E1E] px-4 py-1.5 text-xs font-medium text-[#E5E5E5] backdrop-blur-3xl">
        {children}
      </span>
    </div>
  );
}

/**
 * Aceternity-inspired TextGenerateEffect for hero headlines.
 */
export function TextGenerateEffect({
  words,
  className,
}: {
  words: string;
  className?: string;
}) {
  const tokens = words.split(' ');
  return (
    <span className={cn('inline-block', className)}>
      {tokens.map((word, idx) => (
        <motion.span
          key={`${word}-${idx}`}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3, delay: idx * 0.05 }}
          className="inline-block mr-[0.26em]"
        >
          {word}
        </motion.span>
      ))}
    </span>
  );
}
