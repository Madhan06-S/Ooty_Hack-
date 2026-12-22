import type { ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  children: ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#2EAD78] text-[#0A0F0C] font-semibold hover:bg-[#38C288] border border-transparent',
  secondary:
    'bg-[#18231D] text-[#F2F6F3] font-medium border border-[#24322B] hover:border-[#2EAD78]/60 hover:bg-[#1F2D25]',
  ghost:
    'bg-transparent text-[#C2CCC5] font-medium border border-transparent hover:bg-[#18231D] hover:text-[#F2F6F3]',
  danger:
    'bg-[#E05A47]/15 text-[#E05A47] font-medium border border-[#E05A47]/40 hover:bg-[#E05A47]/25',
};

export function Button({
  variant = 'secondary',
  className = '',
  children,
  ...props
}: ButtonProps) {
  return (
    <button
      {...props}
      className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-[14px] transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </button>
  );
}
