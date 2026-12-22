import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
  tone?: 'default' | 'elevated' | 'gain' | 'audit' | 'loss' | 'model';
}

const TONE_CLASSES: Record<NonNullable<CardProps['tone']>, string> = {
  default: 'border-[#24322B] bg-[#111915]',
  elevated: 'border-[#2A3B32] bg-[#18231D]',
  gain: 'border-[#2EAD78]/35 bg-[#111915]',
  audit: 'border-[#E09F3E]/35 bg-[#111915]',
  loss: 'border-[#E05A47]/40 bg-[#111915]',
  model: 'border-[#4D9DE0]/35 bg-[#111915]',
};

export function Card({ children, className = '', tone = 'default' }: CardProps) {
  return (
    <div
      className={`rounded-2xl border p-6 shadow-[0_8px_24px_-12px_rgba(0,0,0,0.6)] ${TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </div>
  );
}
