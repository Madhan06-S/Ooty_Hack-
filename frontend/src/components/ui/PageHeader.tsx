import type { ReactNode } from 'react';

interface PageHeaderProps {
  title: string;
  description: string;
  action?: ReactNode;
}

export function PageHeader({ title, description, action }: PageHeaderProps) {
  return (
    <div className="flex flex-col justify-between gap-4 border-b border-[#24322B] pb-6 lg:flex-row lg:items-end">
      <div className="max-w-3xl space-y-2">
        <h1 className="font-display text-3xl font-semibold text-[#F2F6F3] sm:text-4xl">
          {title}
        </h1>
        <p className="text-[15px] leading-relaxed text-[#C2CCC5]">
          {description}
        </p>
      </div>
      {action && <div className="flex shrink-0 flex-wrap gap-2">{action}</div>}
    </div>
  );
}
