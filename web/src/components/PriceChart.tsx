'use client';

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Area,
  AreaChart,
} from 'recharts';
import { format } from 'date-fns';
import type { PriceHistoryPoint } from '@/types';

interface PriceChartProps {
  data: PriceHistoryPoint[];
  height?: number;
  showArea?: boolean;
}

export function PriceChart({ data, height = 300, showArea = true }: PriceChartProps) {
  const formattedData = data.map((point) => ({
    ...point,
    dateFormatted: format(new Date(point.date), 'MMM d'),
    valueFormatted: point.value.toFixed(2),
  }));

  const minValue = Math.min(...data.map((d) => d.value)) * 0.95;
  const maxValue = Math.max(...data.map((d) => d.value)) * 1.05;

  if (data.length === 0) {
    return (
      <div className="flex items-center justify-center h-64 text-gray-400">
        No price history available
      </div>
    );
  }

  const ChartComponent = showArea ? AreaChart : LineChart;

  return (
    <ResponsiveContainer width="100%" height={height}>
      <ChartComponent data={formattedData}>
        <defs>
          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
            <stop offset="5%" stopColor="#dc5f4f" stopOpacity={0.3} />
            <stop offset="95%" stopColor="#dc5f4f" stopOpacity={0} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
        <XAxis
          dataKey="dateFormatted"
          tick={{ fontSize: 12, fill: '#6b7280' }}
          tickLine={{ stroke: '#e5e7eb' }}
          axisLine={{ stroke: '#e5e7eb' }}
        />
        <YAxis
          domain={[minValue, maxValue]}
          tick={{ fontSize: 12, fill: '#6b7280' }}
          tickLine={{ stroke: '#e5e7eb' }}
          axisLine={{ stroke: '#e5e7eb' }}
          tickFormatter={(value) => `$${value.toFixed(0)}`}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: 'white',
            border: '1px solid #e5e7eb',
            borderRadius: '8px',
            boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)',
          }}
          formatter={(value: number) => [
            `$${value.toFixed(2)}`,
            'Value',
          ]}
          labelFormatter={(label) => label}
        />
        {showArea ? (
          <Area
            type="monotone"
            dataKey="value"
            stroke="#dc5f4f"
            strokeWidth={2}
            fill="url(#colorValue)"
          />
        ) : (
          <Line
            type="monotone"
            dataKey="value"
            stroke="#dc5f4f"
            strokeWidth={2}
            dot={false}
            activeDot={{ r: 4, fill: '#dc5f4f' }}
          />
        )}
      </ChartComponent>
    </ResponsiveContainer>
  );
}
