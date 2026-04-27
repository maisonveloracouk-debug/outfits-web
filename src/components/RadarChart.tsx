'use client';

import {
  Radar,
  RadarChart as RechartsRadarChart,
  PolarGrid,
  PolarAngleAxis,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { Category } from '@/types';

interface Props {
  categories: Category[];
}

export default function RadarChart({ categories }: Props) {
  const data = categories.map(c => ({
    subject: c.icon + ' ' + c.name,
    score: c.score,
    fullMark: 100,
  }));

  return (
    <ResponsiveContainer width="100%" height={320}>
      <RechartsRadarChart cx="50%" cy="50%" outerRadius="75%" data={data}>
        <PolarGrid stroke="#ffffff10" />
        <PolarAngleAxis
          dataKey="subject"
          tick={{ fill: '#9ca3af', fontSize: 11, fontWeight: 500 }}
        />
        <Tooltip
          contentStyle={{
            backgroundColor: '#12121f',
            border: '1px solid #6366f130',
            borderRadius: '8px',
            color: '#e5e7eb',
          }}
          formatter={(value: number) => [`${value.toFixed(1)}%`, 'Score']}
        />
        <Radar
          name="Score"
          dataKey="score"
          stroke="#6366f1"
          fill="#6366f1"
          fillOpacity={0.25}
          strokeWidth={2}
        />
      </RechartsRadarChart>
    </ResponsiveContainer>
  );
}
