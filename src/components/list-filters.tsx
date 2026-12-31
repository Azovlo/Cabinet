'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Search } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

interface Props {
  basePath: string;
  placeholder: string;
  options: { value: string; label: string }[];
  initialQuery?: string;
  initialStatus?: string;
  allLabel?: string;
}

export function ListFilters({ basePath, placeholder, options, initialQuery = '', initialStatus = 'all', allLabel = 'Все' }: Props) {
  const router = useRouter();
  const [query, setQuery] = useState(initialQuery);
  const [status, setStatus] = useState(initialStatus);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const navigate = (nextQuery: string, nextStatus: string) => {
    const params = new URLSearchParams();
    if (nextQuery.trim()) params.set('q', nextQuery.trim());
    if (nextStatus && nextStatus !== 'all') params.set('status', nextStatus);
    const suffix = params.toString();
    router.replace(suffix ? `${basePath}?${suffix}` : basePath, { scroll: false });
  };

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <div className="flex flex-col gap-2 pt-4 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
        <Input
          type="search"
          value={query}
          placeholder={placeholder}
          className="w-full rounded-lg bg-background pl-8"
          onChange={(event) => {
            const value = event.target.value;
            setQuery(value);
            if (timer.current) clearTimeout(timer.current);
            timer.current = setTimeout(() => navigate(value, status), 250);
          }}
        />
      </div>
      <Select
        value={status}
        onValueChange={(value) => {
          setStatus(value);
          navigate(query, value);
        }}
      >
        <SelectTrigger className="w-full sm:w-52">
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
  );
}
