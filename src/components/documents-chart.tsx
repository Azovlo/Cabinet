'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';

const chartConfig = {
  created: { label: 'Создано документов', color: 'hsl(var(--chart-1))' },
  paid: { label: 'Оплачено', color: 'hsl(var(--chart-2))' },
};

export function DocumentsChart({ data }: { data: { month: string; created: number; paid: number }[] }) {
  return (
    <ChartContainer config={chartConfig} className="h-[300px] w-full">
      <BarChart data={data}>
        <CartesianGrid vertical={false} />
        <XAxis dataKey="month" tickLine={false} tickMargin={10} axisLine={false} fontSize={12} />
        <YAxis fontSize={12} tickLine={false} axisLine={false} allowDecimals={false} />
        <ChartTooltip cursor={{ fill: 'hsl(var(--muted))' }} content={<ChartTooltipContent />} />
        <ChartLegend content={<ChartLegendContent />} />
        <Bar dataKey="created" fill="var(--color-created)" radius={[4, 4, 0, 0]} />
        <Bar dataKey="paid" fill="var(--color-paid)" radius={[4, 4, 0, 0]} />
      </BarChart>
    </ChartContainer>
  );
}
