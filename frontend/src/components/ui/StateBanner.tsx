import { AlertTriangle, CheckCircle2, Info, Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';

interface StateBannerProps {
  kind: 'loading' | 'empty' | 'error' | 'success' | 'info';
  title: string;
  message: string;
  action?: ReactNode;
}

const STYLES: Record<StateBannerProps['kind'], string> = {
  loading: 'border-[#4D9DE0]/40 bg-[#4D9DE0]/10 text-[#F2F6F3]',
  empty: 'border-[#24322B] bg-[#111915] text-[#C2CCC5]',
  error: 'border-[#E05A47]/50 bg-[#E05A47]/10 text-[#F2F6F3]',
  success: 'border-[#2EAD78]/45 bg-[#2EAD78]/10 text-[#F2F6F3]',
  info: 'border-[#E09F3E]/45 bg-[#E09F3E]/10 text-[#F2F6F3]',
};

export function StateBanner({
  kind,
  title,
  message,
  action,
}: StateBannerProps) {
  const Icon =
    kind === 'loading'
      ? Loader2
      : kind === 'error'
        ? AlertTriangle
        : kind === 'success'
          ? CheckCircle2
          : Info;

  const iconColor =
    kind === 'loading'
      ? 'text-[#4D9DE0] animate-spin'
      : kind === 'error'
        ? 'text-[#E05A47]'
        : kind === 'success'
          ? 'text-[#2EAD78]'
          : kind === 'info'
            ? 'text-[#E09F3E]'
            : 'text-[#8E9B93]';

  return (
    <div
      className={`flex flex-col justify-between gap-4 rounded-xl border p-4 sm:flex-row sm:items-center ${STYLES[kind]}`}
    >
      <div className="flex items-start gap-3">
        <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
        <div>
          <div className="text-[14px] font-semibold text-[#F2F6F3]">{title}</div>
          <p className="mt-1 text-[13px] leading-relaxed text-[#C2CCC5]">
            {message}
          </p>
        </div>
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
