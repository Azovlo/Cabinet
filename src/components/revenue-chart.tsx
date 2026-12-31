'use client';

import { Area, AreaChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import { ChartContainer, ChartTooltip, ChartTooltipContent } from '@/components/ui/chart';

const chartConfig = {
  revenue: { label: 'Доход', color: 'hsl(var(--chart-1))' },
};

export function RevenueChart({ data }: { data: { week: string; revenue: number }[] }) {
  return (
    <ChartContainer config={chartConfig} className="h-[260px] w-full">
      <AreaChart data={data} margin={{ top: 10, right: 10, left: -12, bottom: 0 }}>
        <defs>
          <linearGradient id="revenue-fill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="hsl(var(--chart-1))" stopOpacity={0.55} />
            <stop offset="100%" stopColor="hsl(var(--chart-1))" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid vertical={false} strokeDasharray="4 6" stroke="hsl(0 0% 100% / 0.06)" />
        <XAxis dataKey="week" tickLine={false} axisLine={false} tickMargin={10} fontSize={11} />
        <YAxis
          tickLine={false}
          axisLine={false}
          fontSize={11}
          width={58}
          tickFormatter={(value: number) => `${Math.round(value / 1000)}к`}
        />
        <ChartTooltip content={<ChartTooltipContent />} />
        <Area
          type="monotone"
          dataKey="revenue"
          stroke="hsl(var(--chart-1))"
          strokeWidth={2.5}
          fill="url(#revenue-fill)"
          animationDuration={1200}
        />
      </AreaChart>
    </ChartContainer>
  );
}
