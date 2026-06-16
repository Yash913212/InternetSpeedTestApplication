import { memo } from 'react';
import { motion } from 'framer-motion';
import {
  HiGlobeAlt,
  HiSignal,
  HiComputerDesktop,
  HiDevicePhoneMobile,
  HiWifi,
  HiServerStack,
} from 'react-icons/hi2';

const icons = {
  isp: <HiServerStack />,
  ip: <HiGlobeAlt />,
  connection: <HiWifi />,
  browser: <HiSignal />,
  device: <HiComputerDesktop />,
  os: <HiDevicePhoneMobile />,
};

const NetworkInfo = memo(function NetworkInfo({ info }) {
  if (!info) return null;

  const items = [
    { key: 'isp', label: 'ISP', value: info.isp, icon: icons.isp },
    { key: 'ip', label: 'Public IP', value: info.ip, icon: icons.ip },
    { key: 'connection', label: 'Connection', value: info.connectionType, icon: icons.connection },
    { key: 'browser', label: 'Browser', value: info.browser, icon: icons.browser },
    { key: 'device', label: 'Device', value: info.deviceType, icon: icons.device },
    { key: 'os', label: 'OS', value: info.os, icon: icons.os },
  ];

  return (
    <motion.div
      className="glass-card"
      style={{ padding: '24px' }}
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, delay: 0.3 }}
    >
      <h3 className="section-title">
        🌐 Network Information
      </h3>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
          gap: '16px',
        }}
      >
        {items.map((item, i) => (
          <motion.div
            key={item.key}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: 0.3 + i * 0.05 }}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: '12px',
              padding: '12px',
              borderRadius: 'var(--radius-md)',
              background: 'var(--bg-card)',
              border: '1px solid var(--border-card)',
            }}
          >
            <div
              style={{
                width: '36px',
                height: '36px',
                borderRadius: '10px',
                background: 'var(--accent-soft)',
                color: 'var(--accent)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '1rem',
                flexShrink: 0,
              }}
            >
              {item.icon}
            </div>
            <div style={{ minWidth: 0 }}>
              <p
                style={{
                  fontSize: '0.7rem',
                  color: 'var(--text-muted)',
                  textTransform: 'uppercase',
                  letterSpacing: '0.06em',
                  fontWeight: '600',
                  marginBottom: '2px',
                }}
              >
                {item.label}
              </p>
              <p
                style={{
                  fontSize: '0.85rem',
                  fontWeight: '600',
                  color: 'var(--text-primary)',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                }}
                title={item.value}
              >
                {item.value || '—'}
              </p>
            </div>
          </motion.div>
        ))}
      </div>
    </motion.div>
  );
});

export default NetworkInfo;
