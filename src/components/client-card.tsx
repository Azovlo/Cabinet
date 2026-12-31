import Link from 'next/link';
import { ArrowUpRight, BellRing, CalendarClock, Sparkles } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { CLIENT_STATUS_LABELS, avatarGradient, formatMoney, initials, relativeDay } from '@/lib/format';
import type { Client } from '@/lib/types';
import { cn } from '@/lib/utils';

export interface ClientCardStats {
  visits: number;
  ltv: number;
  nextVisit: string | null;
  lastVisit: string | null;
  needsAttention: boolean;
}

export function ClientCard({ client, stats, delay = 0 }: { client: Client; stats: ClientCardStats; delay?: number }) {
  return (
    <Link
      href={`/clients/${client.id}`}
      className="glass card-hover fade-up group relative flex flex-col gap-4 rounded-2xl p-5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start gap-3">
        <div className="relative">
          <Avatar className="h-12 w-12 ring-2 ring-white/10">
            <AvatarFallback
              className="text-sm font-semibold text-white"
              style={{ backgroundImage: avatarGradient(client.id + client.name) }}
            >
              {initials(client.name)}
            </AvatarFallback>
          </Avatar>
          <span
            className={cn(
              'absolute -bottom-0.5 -right-0.5 h-3.5 w-3.5 rounded-full border-2 border-card',
              client.status === 'active' && 'bg-emerald-400',
              client.status === 'lead' && 'bg-amber-400',
              client.status === 'paused' && 'bg-slate-500'
            )}
          />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <h3 className="truncate font-headline text-base font-semibold group-hover:text-primary">{client.name}</h3>
            {stats.needsAttention && (
              <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-amber-500/15 text-amber-300" title="Пора напомнить о себе">
                <BellRing className="h-3 w-3" />
              </span>
            )}
          </div>
          <p className="truncate text-xs text-muted-foreground">
            {client.phone}
            {client.telegram ? ` · ${client.telegram}` : ''}
          </p>
        </div>
        <ArrowUpRight className="h-4 w-4 shrink-0 text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-primary" />
      </div>

      {client.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {client.tags.map((tag) => (
            <Badge key={tag} variant="outline" className="rounded-md border-white/10 bg-white/[0.04] text-[11px] font-normal text-muted-foreground">
              {tag}
            </Badge>
          ))}
        </div>
      )}

      <div className="mt-auto grid grid-cols-3 gap-2 border-t border-white/5 pt-3 text-center">
        <div>
          <p className="font-headline text-sm font-semibold">{stats.visits}</p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">визитов</p>
        </div>
        <div>
          <p className="font-headline text-sm font-semibold">{formatMoney(stats.ltv)}</p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">вклад</p>
        </div>
        <div>
          <p className="flex items-center justify-center gap-1 font-headline text-sm font-semibold">
            {stats.nextVisit ? (
              <>
                <Sparkles className="h-3 w-3 text-primary" />
                {relativeDay(stats.nextVisit)}
              </>
            ) : (
              <span className="text-muted-foreground">—</span>
            )}
          </p>
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground">встреча</p>
        </div>
      </div>

      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
        <span className="inline-flex items-center gap-1">
          <CalendarClock className="h-3 w-3" />
          {stats.lastVisit ? `визит ${relativeDay(stats.lastVisit)}` : 'ещё не встречались'}
        </span>
        <span
          className={cn(
            'rounded-full px-2 py-0.5',
            client.status === 'active' && 'bg-emerald-500/10 text-emerald-300',
            client.status === 'lead' && 'bg-amber-500/10 text-amber-300',
            client.status === 'paused' && 'bg-slate-500/10 text-slate-400'
          )}
        >
          {CLIENT_STATUS_LABELS[client.status]}
        </span>
      </div>
    </Link>
  );
}
