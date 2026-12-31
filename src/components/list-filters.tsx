'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { cn } from '@/lib/utils';

interface Props {
  basePath: string;
  placeholder: string;
  options: { value: string; label: string }[];
  initialQuery?: string;
  initialStatus?: string;
  allLabel?: string;
  tags?: string[];
  activeTag?: string;
}

export function ListFilters({
  basePath,
  placeholder,
  options,
  initialQuery = '',
  initialStatus = 'all',
  allLabel = 'Все',
  tags = [],
  activeTag = '',
}: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const [tag, setTag] = useState(activeTag);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigate = (next: { query?: string; status?: string; tag?: string }) => {
    const params = new URLSearchParams();
    const nextQuery = next.query ?? query;
    const nextStatus = next.status ?? status;
    const nextTag = next.tag ?? tag;
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    if (nextStatus && nextStatus !== 'all') params.set('status', nextStatus);
    if (nextTag) params.set('tag', nextTag);
    const suffix = params.toString();
    router.replace(suffix ? `${basePath}?${suffix}` : basePath, { scroll: false });
  };

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    []
  );

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            type="search"
            value={query}
            placeholder={placeholder}
            className="h-11 rounded-xl border-white/10 bg-white/[0.04] pl-9"
            onChange={(event) => {
              const value = event.target.value;
              setQuery(value);
              if (timer.current) clearTimeout(timer.current);
              timer.current = setTimeout(() => navigate({ query: value }), 250);
            }}
          />
        </div>
        <Select
          value={status}
          onValueChange={(value) => {
            setStatus(value);
            navigate({ status: value });
          }}
        >
          <SelectTrigger className="h-11 w-full rounded-xl border-white/10 bg-white/[0.04] sm:w-48">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{allLabel}</SelectItem>
            {options.map((option) => (
              <SelectItem key={option.value} value={option.value}>
                {option.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {tags.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5">
          {tags.map((item) => {
            const active = item === tag;
            return (
              <button
                key={item}
                type="button"
                onClick={() => {
                  const next = active ? '' : item;
                  setTag(next);
                  navigate({ tag: next });
                }}
                className={cn(
                  'rounded-full border px-3 py-1 text-xs transition-all',
                  active
                    ? 'border-primary/50 bg-primary/15 text-primary'
                    : 'border-white/10 bg-white/[0.03] text-muted-foreground hover:border-white/20 hover:text-foreground'
                )}
              >
                {item}
              </button>
            );
          })}
          {tag && (
            <button
              type="button"
              onClick={() => {
                setTag('');
                navigate({ tag: '' });
              }}
              className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs text-muted-foreground hover:text-rose-300"
            >
              <X className="h-3 w-3" /> сбросить
            </button>
          )}
        </div>
      )}
    </div>
  );
}
