import { useTheme } from '../context/ThemeContext';
import { motion } from 'framer-motion';
import { HiSun, HiMoon } from 'react-icons/hi2';

export default function Header() {
  const { theme, toggleTheme } = useTheme();

  return (
    <header
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '20px 0',
        marginBottom: '16px',
      }}
    >
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        style={{ display: 'flex', alignItems: 'center', gap: '12px' }}
      >
        {/* Logo */}
        <div
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, var(--accent), var(--secondary))',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.25rem',
            boxShadow: '0 4px 16px var(--accent-glow)',
          }}
        >
          ⚡
        </div>
        <div>
          <h1
            style={{
              fontSize: '1.25rem',
              fontWeight: '800',
              letterSpacing: '-0.02em',
              lineHeight: 1.2,
            }}
            className="gradient-text"
          >
            SpeedPulse
          </h1>
          <p
            style={{
              fontSize: '0.7rem',
              color: 'var(--text-muted)',
              fontWeight: '500',
              letterSpacing: '0.04em',
              textTransform: 'uppercase',
            }}
          >
            Network Analytics
          </p>
        </div>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.5 }}
        style={{ display: 'flex', alignItems: 'center', gap: '16px' }}
      >
        <button
          className="theme-toggle"
          onClick={toggleTheme}
          aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
        >
          <motion.div
            className="toggle-knob"
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {theme === 'dark' ? (
              <HiMoon style={{ fontSize: '12px', color: 'white' }} />
            ) : (
              <HiSun style={{ fontSize: '12px', color: 'white' }} />
            )}
          </motion.div>
        </button>
      </motion.div>
    </header>
  );
}
