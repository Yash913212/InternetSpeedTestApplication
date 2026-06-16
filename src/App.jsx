import { useState, useCallback, useRef, useMemo, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  HiArrowDown,
  HiArrowUp,
  HiSignal,
  HiClock,
  HiExclamationTriangle,
  HiServerStack,
} from 'react-icons/hi2';

import Header from './components/Header';
import NetworkBackground from './components/NetworkBackground';
import Speedometer from './components/Speedometer';
import StatCard from './components/StatCard';
import SpeedChart from './components/SpeedChart';
import HistoryTable from './components/HistoryTable';
import NetworkInfo from './components/NetworkInfo';
import confetti from 'canvas-confetti';

import {
  measurePing,
  measureDownload,
  measureUpload,
  measureJitter,
  getNetworkInfo,
  getHistory,
  addToHistory,
} from './services/speedTest';

export default function App() {
  const [isRunning, setIsRunning] = useState(false);
  const [phase, setPhase] = useState('idle');
  const [currentSpeed, setCurrentSpeed] = useState(0);
  const [results, setResults] = useState({
    ping: null,
    download: null,
    upload: null,
    jitter: null,
    packetLoss: null,
  });
  const [networkInfo, setNetworkInfo] = useState(null);
  const [history, setHistory] = useState([]);

  // Load history on mount
  useEffect(() => {
    async function load() {
      const data = await getHistory();
      setHistory(data);
    }
    load();
  }, []);

  // Compute trends from history
  const trends = useMemo(() => {
    if (history.length < 2) return {};
    const latest = history[0];
    const previous = history[1];
    return {
      download: previous.download > 0 ? Math.round(((latest.download - previous.download) / previous.download) * 100) : null,
      upload: previous.upload > 0 ? Math.round(((latest.upload - previous.upload) / previous.upload) * 100) : null,
      ping: previous.ping > 0 ? Math.round(((previous.ping - latest.ping) / previous.ping) * 100) : null,
    };
  }, [history]);

  // Chart data from history
  const chartData = useMemo(() => {
    const reversed = [...history].reverse().slice(-10);
    return {
      labels: reversed.map((h) =>
        new Date(h.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
      ),
      download: reversed.map((h) => h.download),
      upload: reversed.map((h) => h.upload),
      ping: reversed.map((h) => h.ping),
    };
  }, [history]);

  // ===== CELEBRATION ANIMATION =====
  useEffect(() => {
    if (phase === 'complete') {
      const duration = 3000;
      const animationEnd = Date.now() + duration;
      const defaults = { startVelocity: 30, spread: 360, ticks: 60, zIndex: 0 };

      const interval = setInterval(function() {
        const timeLeft = animationEnd - Date.now();

        if (timeLeft <= 0) {
          return clearInterval(interval);
        }

        const particleCount = 50 * (timeLeft / duration);
        // since particles fall down, start a bit higher than random
        confetti(Object.assign({}, defaults, { particleCount, origin: { x: Math.random(), y: Math.random() - 0.2 } }));
      }, 250);
    }
  }, [phase]);

  // ===== RUN CUSTOM TEST =====
  const runTest = useCallback(async () => {
    if (isRunning) return;
    setIsRunning(true);
    
    setResults({ ping: null, download: null, upload: null, jitter: null, packetLoss: null });
    setCurrentSpeed(0);

    try {
      // Fetch network info
      const infoPromise = getNetworkInfo();

      // Ping
      setPhase('ping');
      const pingResult = await measurePing(12);
      setResults((prev) => ({ ...prev, ping: pingResult.avg, packetLoss: pingResult.packetLoss }));
      setCurrentSpeed(pingResult.avg);

      // Jitter
      setPhase('jitter');
      const jitter = await measureJitter(10);
      setResults((prev) => ({ ...prev, jitter }));

      // Download
      setPhase('download');
      const download = await measureDownload((progress) => {
        setCurrentSpeed(progress.currentSpeed);
      });
      setResults((prev) => ({ ...prev, download }));

      // Upload
      setPhase('upload');
      setCurrentSpeed(0);
      const upload = await measureUpload((progress) => {
        setCurrentSpeed(progress.currentSpeed);
      });
      setResults((prev) => ({ ...prev, upload }));

      setPhase('complete');
      setCurrentSpeed(download);

      const info = await infoPromise;
      setNetworkInfo(info);

      const newHistory = await addToHistory({
        download,
        upload,
        ping: pingResult.avg,
        jitter,
        packetLoss: pingResult.packetLoss,
      });
      setHistory(newHistory);
    } catch (err) {
      console.error('Speed test error:', err);
      setPhase('idle');
    } finally {
      setIsRunning(false);
    }
  }, [isRunning]);

  const handleHistoryChange = useCallback((updated) => {
    setHistory(updated);
  }, []);

  return (
    <>
      <NetworkBackground />

      <div className="app-container">
        <Header />

        {/* Hero Section */}
        <motion.section
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          style={{
            textAlign: 'center',
            padding: '32px 0 48px',
          }}
        >
          <motion.h2
            style={{
              fontSize: 'clamp(1.8rem, 4vw, 2.8rem)',
              fontWeight: '800',
              letterSpacing: '-0.03em',
              lineHeight: 1.2,
              marginBottom: '12px',
            }}
            className="gradient-text"
          >
            Internet Speed Tester
          </motion.h2>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            style={{
              fontSize: '1rem',
              color: 'var(--text-secondary)',
              maxWidth: '460px',
              margin: '0 auto 40px',
              lineHeight: 1.6,
            }}
          >
            Measure your network performance with real-time analytics.
          </motion.p>

          {/* Speedometer */}
          <motion.div
            animate={phase === 'complete' ? { scale: [1, 1.05, 1], transition: { duration: 0.5, ease: 'easeOut' } } : {}}
          >
            <Speedometer
              value={currentSpeed}
              maxValue={100}
              label="Mbps"
              phase={phase}
              isRunning={isRunning}
            />
          </motion.div>

          {/* Start Button */}
          <motion.div
            style={{ marginTop: '28px' }}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <button
              className={`btn-primary ${isRunning ? 'pulse-glow' : ''}`}
              onClick={runTest}
              disabled={isRunning}
              id="start-test-button"
              aria-label={isRunning ? 'Speed test in progress' : 'Start speed test'}
              style={{
                fontSize: '1.05rem',
                padding: '16px 56px',
                opacity: isRunning ? 0.7 : 1,
                cursor: isRunning ? 'not-allowed' : 'pointer',
              }}
            >
              <span>
                {isRunning ? (
                  <span style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                    <span className="loading-dots">
                      <span></span><span></span><span></span>
                    </span>
                    Testing...
                  </span>
                ) : phase === 'complete' ? (
                  '⟳ Test Again'
                ) : (
                  '⚡ Start Test'
                )}
              </span>
            </button>
          </motion.div>
        </motion.section>

        {/* Stats Dashboard */}
        <AnimatePresence>
          {(results.ping !== null || results.download !== null) && (
            <motion.section
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              style={{ marginBottom: '32px' }}
            >
              <div className="dashboard-grid">
                <StatCard
                  icon={<HiSignal />}
                  label="Ping"
                  value={results.ping}
                  unit="ms"
                  color="#10B981"
                  delay={0}
                  trend={trends.ping}
                />
                <StatCard
                  icon={<HiArrowDown />}
                  label="Download"
                  value={results.download}
                  unit="Mbps"
                  color="var(--accent)"
                  delay={0.1}
                  trend={trends.download}
                />
                <StatCard
                  icon={<HiArrowUp />}
                  label="Upload"
                  value={results.upload}
                  unit="Mbps"
                  color="#7C3AED"
                  delay={0.2}
                  trend={trends.upload}
                />
                <StatCard
                  icon={<HiClock />}
                  label="Jitter"
                  value={results.jitter}
                  unit="ms"
                  color="#F59E0B"
                  delay={0.3}
                />
                <StatCard
                  icon={<HiExclamationTriangle />}
                  label="Packet Loss"
                  value={results.packetLoss}
                  unit="%"
                  color={results.packetLoss > 0 ? '#EF4444' : '#10B981'}
                  delay={0.4}
                />
                <StatCard
                  icon={<HiServerStack />}
                  label="ISP"
                  value={networkInfo?.isp || '—'}
                  color="#6366F1"
                  delay={0.5}
                />
              </div>
            </motion.section>
          )}
        </AnimatePresence>

        {/* Network Info */}
        {networkInfo && (
          <section style={{ marginBottom: '32px' }}>
            <NetworkInfo info={networkInfo} />
          </section>
        )}

        {/* Charts Section */}
        {history.length > 0 && (
          <section style={{ marginBottom: '32px' }}>
            <motion.h3
              className="section-title"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
            >
              📈 Performance History
            </motion.h3>
            <div className="charts-grid">
              <SpeedChart
                title="Download Speed"
                data={chartData.download}
                labels={chartData.labels}
                color="#00E5FF"
                icon={<HiArrowDown />}
                delay={0}
              />
              <SpeedChart
                title="Upload Speed"
                data={chartData.upload}
                labels={chartData.labels}
                color="#7C3AED"
                icon={<HiArrowUp />}
                delay={0.1}
              />
              <SpeedChart
                title="Ping Latency"
                data={chartData.ping}
                labels={chartData.labels}
                color="#10B981"
                icon={<HiSignal />}
                unit="ms"
                delay={0.2}
              />
            </div>
          </section>
        )}

        {/* History Table */}
        <section style={{ marginBottom: '64px' }}>
          <HistoryTable
            history={history}
            onHistoryChange={handleHistoryChange}
          />
        </section>

        {/* Footer */}
        <footer
          style={{
            textAlign: 'center',
            padding: '24px 0 40px',
            color: 'var(--text-muted)',
            fontSize: '0.8rem',
            borderTop: '1px solid var(--border-card)',
          }}
        >
          <p>
            <span className="gradient-text" style={{ fontWeight: '600' }}>SpeedPulse</span>
            {' '}— Built with React, Express & Canvas API
          </p>
          <p style={{ marginTop: '4px', opacity: 0.7 }}>
            Results may vary based on network conditions, server load, and browser capabilities.
          </p>
        </footer>
      </div>
    </>
  );
}
