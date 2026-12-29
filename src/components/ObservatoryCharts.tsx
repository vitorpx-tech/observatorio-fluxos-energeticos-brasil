import React from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ComexQueryMode, FamilyFilterId } from '../types/observatory';

export interface PartnerChartRow {
  country: string;
  fullCountry: string;
  metricValue: number;
}

export interface TimeSeriesChartRow {
  period: string;
  importFobM: number;
  exportFobM: number;
  totalFobM: number;
  importKt: number;
  exportKt: number;
  totalKt: number;
}

export const PartnerRankingChart: React.FC<{
  data: PartnerChartRow[];
  chartMetric: 'fob' | 'tons';
  family: FamilyFilterId;
}> = ({ data, chartMetric, family }) => {
  return (
    <div className="flex-1 min-h-[360px]">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          layout="vertical"
          margin={{ top: 4, right: 16, left: 6, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
          <XAxis
            type="number"
            tick={{ fontSize: 11, fill: '#475569' }}
            unit={chartMetric === 'fob' ? 'M' : 'kt'}
          />
          <YAxis
            type="category"
            dataKey="country"
            width={108}
            tick={{ fontSize: 11, fill: '#0f172a' }}
          />
          <Tooltip
            formatter={(value: unknown) => {
              const num = Number(value) || 0;
              return chartMetric === 'fob'
                ? [`US$ ${num.toFixed(2)} M`, 'Valor FOB']
                : [`${num.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kt`, 'Massa Líquida'];
            }}
            contentStyle={{
              fontSize: '12px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
            }}
          />
          <Bar
            dataKey="metricValue"
            fill={
              family === 'fuels'
                ? '#b45309'
                : family === 'natural_gas'
                  ? '#0f766e'
                  : '#0369a1'
            }
            radius={[0, 3, 3, 0]}
            barSize={20}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export const TimeSeriesFlowChart: React.FC<{
  data: TimeSeriesChartRow[];
  chartMetric: 'fob' | 'tons';
  mode: ComexQueryMode;
  family: FamilyFilterId;
}> = ({ data, chartMetric, mode, family }) => {
  return (
    <div className="h-[240px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          data={data}
          margin={{ top: 8, right: 16, left: 4, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey="period"
            tick={{ fontSize: 11, fill: '#475569' }}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 11, fill: '#475569' }}
            unit={chartMetric === 'fob' ? 'M' : 'kt'}
            width={64}
          />
          <Tooltip
            formatter={(value: unknown, name: unknown) => {
              const num = Number(value) || 0;
              const label = String(name || '');
              return chartMetric === 'fob'
                ? [`US$ ${num.toLocaleString('pt-BR', { maximumFractionDigits: 2 })} M`, label]
                : [`${num.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kt`, label];
            }}
            contentStyle={{
              fontSize: '12px',
              borderRadius: '6px',
              border: '1px solid #cbd5e1',
            }}
          />
          {mode === 'comparative' ? (
            <>
              <Legend wrapperStyle={{ fontSize: '11px' }} />
              <Bar
                dataKey={chartMetric === 'fob' ? 'importFobM' : 'importKt'}
                name="Importação"
                fill="#0369a1"
                radius={[3, 3, 0, 0]}
                maxBarSize={38}
              />
              <Bar
                dataKey={chartMetric === 'fob' ? 'exportFobM' : 'exportKt'}
                name="Exportação"
                fill="#0f766e"
                radius={[3, 3, 0, 0]}
                maxBarSize={38}
              />
            </>
          ) : (
            <Bar
              dataKey={chartMetric === 'fob' ? 'totalFobM' : 'totalKt'}
              name={mode === 'export' ? 'Exportação' : 'Importação'}
              fill={
                family === 'fuels'
                  ? '#b45309'
                  : family === 'natural_gas'
                    ? '#0f766e'
                    : '#0369a1'
              }
              radius={[3, 3, 0, 0]}
              maxBarSize={44}
            />
          )}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};
