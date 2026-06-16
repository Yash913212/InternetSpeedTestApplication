import { useMemo, memo } from 'react';
import { motion } from 'framer-motion';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Line } from 'react-chartjs-2';
import { useTheme } from '../context/ThemeContext';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip, Legend);

const SpeedChart = memo(function SpeedChart({ title, data = [], labels = [], color, icon, unit = 'Mbps', delay = 0 }) {
  const { theme } = useTheme();
  const isDark = theme === 'dark';

  const chartData = useMemo(() => ({
    labels: labels.length > 0 ? labels : data.map((_, i) => `#${i + 1}`),
    datasets: [
      {
        label: title,
        data: data,
        borderColor: color,
        backgroundColor: `${color}20`,
        fill: true,
        tension: 0.4,
        pointRadius: 4,
        pointHoverRadius: 7,
        pointBackgroundColor: color,
        pointBorderColor: isDark ? '#0B1220' : '#F8FAFC',
        pointBorderWidth: 2,
        borderWidth: 2.5,
      },
    ],
  }), [data, labels, title, color, isDark]);

  const options = useMemo(() => ({
    responsive: true,
    maintainAspectRatio: false,
    interaction: {
      mode: 'index',
      intersect: false,
    },
    plugins: {
      legend: {
        display: false,
      },
      tooltip: {
        backgroundColor: isDark ? 'rgba(15, 23, 42, 0.95)' : 'rgba(255, 255, 255, 0.95)',
        titleColor: isDark ? '#F1F5F9' : '#0F172A',
        bodyColor: isDark ? '#94A3B8' : '#475569',
        borderColor: isDark ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.1)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        titleFont: { family: 'Inter', weight: '600' },
        bodyFont: { family: 'JetBrains Mono' },
        callbacks: {
          label: (ctx) => `${ctx.parsed.y} ${unit}`,
        },
      },
    },
    scales: {
      x: {
        grid: {
          color: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
        },
        ticks: {
          color: isDark ? '#64748B' : '#94A3B8',
          font: { family: 'Inter', size: 11 },
        },
        border: { display: false },
      },
      y: {
        grid: {
          color: isDark ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.04)',
        },
        ticks: {
          color: isDark ? '#64748B' : '#94A3B8',
          font: { family: 'JetBrains Mono', size: 11 },
          callback: (v) => `${v}`,
        },
        border: { display: false },
        beginAtZero: true,
      },
    },
  }), [isDark, unit]);

  return (
    <motion.div
      className="glass-card"
      style={{ padding: '24px' }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: '10px',
          marginBottom: '20px',
        }}
      >
        <span style={{ color, fontSize: '1.1rem' }}>{icon}</span>
        <h3
          style={{
            fontSize: '0.95rem',
            fontWeight: '600',
            color: 'var(--text-primary)',
          }}
        >
          {title}
        </h3>
      </div>
      <div className="chart-container">
        {data.length > 0 ? (
          <Line data={chartData} options={options} />
        ) : (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: '100%',
              color: 'var(--text-muted)',
              fontSize: '0.85rem',
            }}
          >
            Run a speed test to see history
          </div>
        )}
      </div>
    </motion.div>
  );
});

export default SpeedChart;
