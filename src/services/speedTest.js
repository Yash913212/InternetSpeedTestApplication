import axios from 'axios';

const API_BASE = import.meta.env.VITE_API_URL || '/api';

const api = axios.create({
  baseURL: API_BASE,
  timeout: 30000,
});

// ===== PING TEST =====
export async function measurePing(samples = 10) {
  const pings = [];
  let failed = 0;

  for (let i = 0; i < samples; i++) {
    try {
      const start = performance.now();
      // Using Cloudflare's edge network for true internet latency
      await axios.get(`https://speed.cloudflare.com/__down?bytes=0&cb=${Date.now()}-${i}`);
      const end = performance.now();
      pings.push(end - start);
    } catch {
      failed++;
    }
    // Small delay between pings
    await new Promise((r) => setTimeout(r, 100));
  }

  if (pings.length === 0) {
    return { avg: 0, min: 0, max: 0, packetLoss: 100 };
  }

  pings.sort((a, b) => a - b);
  // Remove top/bottom outliers
  const trimmed = pings.length > 4 ? pings.slice(1, -1) : pings;
  const avg = trimmed.reduce((a, b) => a + b, 0) / trimmed.length;
  const min = Math.min(...pings);
  const max = Math.max(...pings);
  const packetLoss = (failed / samples) * 100;

  return { avg: Math.round(avg * 100) / 100, min: Math.round(min * 100) / 100, max: Math.round(max * 100) / 100, packetLoss: Math.round(packetLoss * 10) / 10 };
}

// ===== JITTER TEST =====
export async function measureJitter(samples = 10) {
  const latencies = [];

  for (let i = 0; i < samples; i++) {
    try {
      const start = performance.now();
      await axios.get(`https://speed.cloudflare.com/__down?bytes=0&cb=${Date.now()}-${i}`);
      const end = performance.now();
      latencies.push(end - start);
    } catch {
      // skip
    }
    await new Promise((r) => setTimeout(r, 100));
  }

  if (latencies.length < 2) return 0;

  // Jitter = average of absolute differences between consecutive latencies
  let totalDiff = 0;
  for (let i = 1; i < latencies.length; i++) {
    totalDiff += Math.abs(latencies[i] - latencies[i - 1]);
  }

  return Math.round((totalDiff / (latencies.length - 1)) * 100) / 100;
}

// ===== DOWNLOAD TEST =====
export async function measureDownload(onProgress) {
  // Test with realistic payload sizes over the internet (up to 25MB)
  const sizes = [262144, 1048576, 5242880, 10485760, 26214400]; // 256KB to 25MB
  const results = [];
  let totalBytes = 0;
  let totalTime = 0;

  for (let i = 0; i < sizes.length; i++) {
    const size = sizes[i];
    try {
      const start = performance.now();
      const response = await axios.get(`https://speed.cloudflare.com/__down?bytes=${size}&cb=${Date.now()}-${i}`, {
        responseType: 'arraybuffer',
      });
      const end = performance.now();

      const duration = (end - start) / 1000; // seconds
      const bytes = response.data.byteLength;
      const bitsPerSecond = (bytes * 8) / duration;
      const mbps = bitsPerSecond / 1_000_000;

      totalBytes += bytes;
      totalTime += duration;
      results.push(mbps);

      if (onProgress) {
        const currentAvg = (totalBytes * 8) / totalTime / 1_000_000;
        onProgress({
          progress: ((i + 1) / sizes.length) * 100,
          currentSpeed: mbps,
          avgSpeed: currentAvg,
          phase: 'download',
        });
      }
    } catch {
      // Continue with remaining sizes
    }
  }

  if (results.length === 0) return 0;

  // Use weighted average (larger downloads are more accurate)
  const avgMbps = (totalBytes * 8) / totalTime / 1_000_000;
  return Math.round(avgMbps * 100) / 100;
}

// ===== UPLOAD TEST =====
export async function measureUpload(onProgress) {
  // Test with realistic payload sizes (up to 10MB)
  const sizes = [131072, 524288, 1048576, 5242880, 10485760]; // 128KB to 10MB
  const results = [];
  let totalBytes = 0;
  let totalTime = 0;

  for (let i = 0; i < sizes.length; i++) {
    const size = sizes[i];
    try {
      // Generate random data in chunks
      const data = new Uint8Array(size);
      const chunkSize = 65536;
      for (let offset = 0; offset < size; offset += chunkSize) {
        const len = Math.min(chunkSize, size - offset);
        crypto.getRandomValues(data.subarray(offset, offset + len));
      }

      const start = performance.now();
      await axios.post(`https://speed.cloudflare.com/__up?cb=${Date.now()}-${i}`, new Blob([data], { type: 'text/plain' }), {
        maxContentLength: Infinity,
        maxBodyLength: Infinity,
      });
      const end = performance.now();

      const duration = (end - start) / 1000;
      const bitsPerSecond = (size * 8) / duration;
      const mbps = bitsPerSecond / 1_000_000;

      totalBytes += size;
      totalTime += duration;
      results.push(mbps);

      if (onProgress) {
        const currentAvg = (totalBytes * 8) / totalTime / 1_000_000;
        onProgress({
          progress: ((i + 1) / sizes.length) * 100,
          currentSpeed: mbps,
          avgSpeed: currentAvg,
          phase: 'upload',
        });
      }
    } catch (err) {
      console.error(`Upload test ${i} failed:`, err.message);
      // Continue
    }
  }

  if (results.length === 0) return 0;

  const avgMbps = (totalBytes * 8) / totalTime / 1_000_000;
  return Math.round(avgMbps * 100) / 100;
}

// ===== NETWORK INFO =====
export async function getNetworkInfo() {
  const info = {
    isp: 'Unknown',
    ip: 'Unknown',
    connectionType: 'Unknown',
    browser: 'Unknown',
    deviceType: 'Unknown',
    os: 'Unknown',
  };

  // Connection type from Network Information API
  if (navigator.connection) {
    const conn = navigator.connection;
    info.connectionType = conn.effectiveType?.toUpperCase() || conn.type || 'Unknown';
    if (conn.type === 'wifi') info.connectionType = 'WiFi';
    if (conn.type === 'ethernet') info.connectionType = 'Ethernet';
  }

  // Browser detection
  const ua = navigator.userAgent;
  if (ua.includes('Firefox')) info.browser = 'Firefox';
  else if (ua.includes('Edg')) info.browser = 'Edge';
  else if (ua.includes('Chrome')) info.browser = 'Chrome';
  else if (ua.includes('Safari')) info.browser = 'Safari';
  else info.browser = 'Other';

  // Device type
  const isMobile = /Android|iPhone|iPad|iPod|webOS|BlackBerry|IEMobile/i.test(ua);
  const isTablet = /iPad|Android(?!.*Mobile)/i.test(ua);
  if (isTablet) info.deviceType = 'Tablet';
  else if (isMobile) info.deviceType = 'Mobile';
  else info.deviceType = 'Desktop';

  // OS detection
  if (ua.includes('Windows')) info.os = 'Windows';
  else if (ua.includes('Mac OS')) info.os = 'macOS';
  else if (ua.includes('Linux')) info.os = 'Linux';
  else if (ua.includes('Android')) info.os = 'Android';
  else if (ua.includes('iOS') || ua.includes('iPhone')) info.os = 'iOS';

  // Get IP from backend
  try {
    const res = await api.get('/ip-info');
    info.ip = res.data.ip;
  } catch {
    info.ip = 'Unavailable';
  }

  // Get ISP from public API
  try {
    const res = await axios.get('https://ipapi.co/json/', { timeout: 5000 });
    if (res.data) {
      info.isp = res.data.org || res.data.asn || 'Unknown';
      if (info.ip === 'Local Development' || info.ip === 'Unavailable') {
        info.ip = res.data.ip || info.ip;
      }
    }
  } catch {
    // ISP info not available
  }

  return info;
}

// ===== HISTORY =====
const HISTORY_KEY = 'speedpulse-history';
const MAX_HISTORY = 50;

function getLocalHistory() {
  try {
    const data = localStorage.getItem(HISTORY_KEY);
    return data ? JSON.parse(data) : [];
  } catch {
    return [];
  }
}

function addToLocalHistory(result) {
  const history = getLocalHistory();
  history.unshift({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    timestamp: new Date().toISOString(),
    ...result,
  });
  if (history.length > MAX_HISTORY) history.length = MAX_HISTORY;
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  return history;
}

function deleteFromLocalHistory(id) {
  const history = getLocalHistory().filter((h) => h.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
  return history;
}

function clearLocalHistory() {
  localStorage.removeItem(HISTORY_KEY);
  return [];
}

export async function getHistory() {
  try {
    const res = await api.get('/history');
    return res.data;
  } catch (error) {
    console.warn('Backend API history call failed. Falling back to local storage.', error);
    return getLocalHistory();
  }
}

export async function addToHistory(result) {
  try {
    const res = await api.post('/history', result);
    if (res.data && Array.isArray(res.data)) {
      return res.data;
    }
    return addToLocalHistory(result);
  } catch (error) {
    console.warn('Failed to add to database. Saving to local storage.', error);
    return addToLocalHistory(result);
  }
}

export async function deleteFromHistory(id) {
  try {
    const res = await api.delete(`/history/${id}`);
    if (res.data && Array.isArray(res.data)) {
      return res.data;
    }
    return deleteFromLocalHistory(id);
  } catch (error) {
    console.warn('Failed to delete from database. Deleting from local storage.', error);
    return deleteFromLocalHistory(id);
  }
}

export async function clearHistory() {
  try {
    const res = await api.delete('/history');
    if (res.data && Array.isArray(res.data)) {
      return res.data;
    }
    return clearLocalHistory();
  } catch (error) {
    console.warn('Failed to clear database history. Clearing local storage.', error);
    return clearLocalHistory();
  }
}
