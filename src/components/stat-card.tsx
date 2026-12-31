import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

interface Props {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  delay?: number;
  tone?: 'violet' | 'cyan' | 'fuchsia' | 'amber';
}

const TONES: Record<NonNullable<Props['tone']>, string> = {
  violet: 'from-violet-500/25 to-violet-500/0 text-violet-300',
  cyan: 'from-cyan-400/25 to-cyan-400/0 text-cyan-300',
  fuchsia: 'from-fuchsia-500/25 to-fuchsia-500/0 text-fuchsia-300',
  amber: 'from-amber-400/25 to-amber-400/0 text-amber-300',
};

export function StatCard({ label, value, hint, icon: Icon, delay = 0, tone = 'violet' }: Props) {
  return (
    <div
      className="glass card-hover stat-glow fade-up relative rounded-2xl p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase tracking-[0.18em] text-muted-foreground">{label}</p>
          <p className="mt-2 font-headline text-3xl font-semibold leading-none tracking-tight">{value}</p>
        </div>
        <div className={cn('grid h-11 w-11 place-items-center rounded-xl bg-gradient-to-br', TONES[tone])}>
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {hint && <p className="mt-3 text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}
