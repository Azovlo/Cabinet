'use client';

import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

const chartConfig = {
  clients: { label: 'Клиентов в работе', color: 'hsl(var(--chart-1))' },
  documents: { label: 'Создано документов', color: 'hsl(var(--chart-2))' },
};

export function TeamChart({ data }: { data: { name: string; clients: number; documents: number }[] }) {
  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <BarChart data={data} margin={{ top: 20, right: 20, left: -10, bottom: 5 }}>
        <XAxis dataKey="name" fontSize={12} tickLine={false} axisLine={false} />
        <YAxis fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="clients" fill="var(--color-clients)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="documents" fill="var(--color-documents)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
