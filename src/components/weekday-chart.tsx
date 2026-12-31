'use client';

import { Bar, BarChart, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

const chartConfig = {
  visits: { label: 'Встречи', color: 'hsl(var(--chart-2))' },
};

export function WeekdayChart({ data }: { data: { day: string; visits: number }[] }) {
  return (
    <ChartContainer config={chartConfig} className="h-[240px] w-full">
      <BarChart data={data} margin={{ top: 10, right: 10, left: -18, bottom: 0 }}>
        <XAxis dataKey="day" tickLine={false} axisLine={false} fontSize={11} />
        <YAxis tickLine={false} axisLine={false} fontSize={11} allowDecimals={false} />
        <ChartTooltip cursor={{ fill: 'hsl(0 0% 100% / 0.04)' }} content={<ChartTooltipContent />} />
        <Bar dataKey="visits" fill="hsl(var(--chart-2))" radius={[8, 8, 0, 0]} animationDuration={900} />
      </BarChart>
    </ChartContainer>
  );
}
