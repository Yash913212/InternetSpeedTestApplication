import { memo } from 'react';
import { motion } from 'framer-motion';

const StatCard = memo(function StatCard({ icon, label, value, unit, color, delay = 0, trend }) {
  const bgColor = color ? `${color}15` : 'var(--accent-soft)';
  const iconColor = color || 'var(--accent)';

  return (
    <motion.div
      className="glass-card stat-card"
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay }}
    >
      <div
        className="stat-icon"
        style={{ background: bgColor, color: iconColor }}
        aria-hidden="true"
      >
        {icon}
      </div>
      <p className="stat-label">{label}</p>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: '6px' }}>
        <span className="stat-value" style={{ color: iconColor }}>
          {value ?? '—'}
        </span>
        {unit && (
          <span
            style={{
              fontSize: '0.85rem',
              color: 'var(--text-muted)',
              fontWeight: '500',
            }}
          >
            {unit}
          </span>
        )}
      </div>
      {trend !== undefined && trend !== null && (
        <div
          style={{
            fontSize: '0.75rem',
            fontWeight: '500',
            color: trend >= 0 ? 'var(--success)' : 'var(--danger)',
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          {trend >= 0 ? '▲' : '▼'} {Math.abs(trend)}%
        </div>
      )}
    </motion.div>
  );
});

export default StatCard;
