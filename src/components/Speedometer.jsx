import { useRef, useEffect, useMemo, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useTheme } from '../context/ThemeContext';

export default function Speedometer({ value = 0, maxValue = 1000, label = 'Mbps', phase = 'idle', isRunning = false }) {
  const canvasRef = useRef(null);
  const { theme } = useTheme();
  const animatedValue = useRef(0);
  const frameRef = useRef(null);

  const isDark = theme === 'dark';
  const accentColor = isDark ? '#00E5FF' : '#2563EB';
  const secondaryColor = '#7C3AED';

  // Smoothly animate value changes
  useEffect(() => {
    const targetValue = Math.min(value, maxValue);
    const step = () => {
      const diff = targetValue - animatedValue.current;
      if (Math.abs(diff) < 0.5) {
        animatedValue.current = targetValue;
      } else {
        animatedValue.current += diff * 0.08;
        frameRef.current = requestAnimationFrame(step);
      }
    };
    frameRef.current = requestAnimationFrame(step);
    return () => { if (frameRef.current) cancelAnimationFrame(frameRef.current); };
  }, [value, maxValue]);

  // Draw the gauge
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    const dpr = window.devicePixelRatio || 1;
    const size = 320;
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    canvas.style.width = '100%';
    canvas.style.height = '100%';
    ctx.scale(dpr, dpr);

    const cx = size / 2;
    const cy = size / 2;
    const radius = size / 2 - 30;
    const startAngle = (3 * Math.PI) / 4;
    const endAngle = (9 * Math.PI) / 4;
    const totalAngle = endAngle - startAngle;

    let raf;

    const draw = () => {
      ctx.clearRect(0, 0, size, size);

      // Background arc (thick and glassy)
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(0,0,0,0.04)';
      ctx.lineWidth = 20;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Inner subtle glow track
      ctx.beginPath();
      ctx.arc(cx, cy, radius, startAngle, endAngle);
      ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.02)' : 'rgba(0,0,0,0.02)';
      ctx.lineWidth = 32;
      ctx.lineCap = 'round';
      ctx.stroke();

      // Tick marks
      const tickCount = 20;
      for (let i = 0; i <= tickCount; i++) {
        const angle = startAngle + (i / tickCount) * totalAngle;
        const isMajor = i % 5 === 0;
        const outerR = radius + (isMajor ? 8 : 4);
        const innerR = radius - (isMajor ? 8 : 4);

        ctx.beginPath();
        ctx.moveTo(
          cx + Math.cos(angle) * innerR,
          cy + Math.sin(angle) * innerR
        );
        ctx.lineTo(
          cx + Math.cos(angle) * outerR,
          cy + Math.sin(angle) * outerR
        );
        ctx.strokeStyle = isDark ? 'rgba(255,255,255,0.15)' : 'rgba(0,0,0,0.12)';
        ctx.lineWidth = isMajor ? 2 : 1;
        ctx.stroke();

        // Labels for major ticks
        if (isMajor) {
          const labelR = radius - 24;
          const val = Math.round((i / tickCount) * maxValue);
          ctx.fillStyle = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)';
          ctx.font = '600 11px Outfit, sans-serif';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText(
            val.toString(),
            cx + Math.cos(angle) * labelR,
            cy + Math.sin(angle) * labelR
          );
        }
      }

      // Value arc with gradient
      const currentVal = animatedValue.current;
      const ratio = Math.min(currentVal / maxValue, 1);
      const valueAngle = startAngle + ratio * totalAngle;

      if (ratio > 0.001) {
        const gradient = ctx.createConicGradient(startAngle, cx, cy);
        gradient.addColorStop(0, accentColor);
        gradient.addColorStop(0.3, secondaryColor);
        gradient.addColorStop(0.8, accentColor);
        gradient.addColorStop(1, '#00FF9D');

        ctx.lineCap = 'round';

        // Outer massive neon glow
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, valueAngle);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 28;
        ctx.globalAlpha = 0.2;
        ctx.stroke();

        // Inner tight neon glow
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, valueAngle);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 14;
        ctx.globalAlpha = 0.6;
        ctx.stroke();

        // Core solid line
        ctx.globalAlpha = 1;
        ctx.beginPath();
        ctx.arc(cx, cy, radius, startAngle, valueAngle);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = 8;
        ctx.stroke();

        // Dynamic futuristic dot indicator
        const dotX = cx + Math.cos(valueAngle) * radius;
        const dotY = cy + Math.sin(valueAngle) * radius;

        // Dot Glow
        ctx.beginPath();
        const dotGrad = ctx.createRadialGradient(dotX, dotY, 0, dotX, dotY, 18);
        dotGrad.addColorStop(0, '#FFFFFF');
        dotGrad.addColorStop(0.2, accentColor);
        dotGrad.addColorStop(1, 'rgba(0,240,255,0)');
        ctx.fillStyle = dotGrad;
        ctx.arc(dotX, dotY, 18, 0, Math.PI * 2);
        ctx.fill();

        // Core pure white dot
        ctx.beginPath();
        ctx.fillStyle = '#FFFFFF';
        ctx.arc(dotX, dotY, 5, 0, Math.PI * 2);
        ctx.fill();
        
        // Inner ring
        ctx.beginPath();
        ctx.strokeStyle = accentColor;
        ctx.lineWidth = 2;
        ctx.arc(dotX, dotY, 8, 0, Math.PI * 2);
        ctx.stroke();
      }

      // Center value typography
      ctx.fillStyle = isDark ? '#F8FAFC' : '#0F172A';
      ctx.font = '800 64px "JetBrains Mono", monospace';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.shadowColor = isDark ? accentColor : 'rgba(0,0,0,0.1)';
      ctx.shadowBlur = isDark ? 20 : 0;
      ctx.fillText(Math.round(currentVal).toString(), cx, cy - 12);
      ctx.shadowBlur = 0; // Reset

      // Center unit label
      ctx.fillStyle = isDark ? 'rgba(255,255,255,0.6)' : 'rgba(0,0,0,0.5)';
      ctx.font = '600 16px Outfit, sans-serif';
      ctx.letterSpacing = '2px';
      ctx.fillText(label, cx, cy + 34);

      // Deep pulsing center orb when running
      if (isRunning) {
        ctx.beginPath();
        const centerGlow = ctx.createRadialGradient(cx, cy, 0, cx, cy, 90);
        centerGlow.addColorStop(0, `${accentColor}1A`);
        centerGlow.addColorStop(0.5, `${secondaryColor}0A`);
        centerGlow.addColorStop(1, `rgba(0,0,0,0)`);
        ctx.fillStyle = centerGlow;
        ctx.arc(cx, cy, 90, 0, Math.PI * 2);
        ctx.fill();
      }

      raf = requestAnimationFrame(draw);
    };

    draw();
    return () => { if (raf) cancelAnimationFrame(raf); };
  }, [theme, maxValue, label, isRunning, accentColor, secondaryColor, isDark]);

  const phaseLabel = useMemo(() => {
    switch (phase) {
      case 'ping': return 'Testing Ping...';
      case 'download': return 'Testing Download...';
      case 'upload': return 'Testing Upload...';
      case 'jitter': return 'Testing Jitter...';
      case 'complete': return 'Test Complete';
      default: return 'Ready to Test';
    }
  }, [phase]);

  return (
    <div className="speedometer-container" role="img" aria-label={`Speed: ${Math.round(value)} ${label}`}>
      <canvas ref={canvasRef} style={{ width: '100%', height: '100%' }} />
      <AnimatePresence mode="wait">
        <motion.p
          key={phase}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -8 }}
          style={{
            textAlign: 'center',
            marginTop: '8px',
            fontSize: '0.85rem',
            fontWeight: '500',
            color: isRunning ? 'var(--accent)' : 'var(--text-muted)',
          }}
        >
          {phaseLabel}
        </motion.p>
      </AnimatePresence>
    </div>
  );
}
