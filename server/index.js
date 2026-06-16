require('dotenv').config();
const express = require('express');
const cors = require('cors');
const crypto = require('crypto');
const { execFile } = require('child_process');
const mongoose = require('mongoose');

const SPEEDTEST_BIN = process.env.SPEEDTEST_BIN || 'speedtest';

const app = express();
const PORT = process.env.PORT || 3001;

// MongoDB Connection
const MONGODB_URI = process.env.MONGODB_URI;
if (MONGODB_URI) {
  mongoose.connect(MONGODB_URI)
    .then(() => console.log('📁 Connected to MongoDB'))
    .catch(err => console.error('❌ MongoDB connection error:', err));
} else {
  console.warn('⚠️ MONGODB_URI is not set. History will not be saved to database.');
}

// History Model
const historySchema = new mongoose.Schema({
  download: { type: Number, required: true },
  upload: { type: Number, required: true },
  ping: { type: Number, required: true },
  jitter: { type: Number, required: true },
  packetLoss: { type: Number, required: true },
  timestamp: { type: Date, default: Date.now }
});
const History = mongoose.model('History', historySchema);

// Rate limiting store
const rateLimitStore = new Map();
const RATE_LIMIT_WINDOW = 60000; // 1 minute
const RATE_LIMIT_MAX = 200;

function rateLimit(req, res, next) {
  const ip = req.ip || req.connection.remoteAddress;
  const now = Date.now();
  const record = rateLimitStore.get(ip);

  if (!record || now - record.start > RATE_LIMIT_WINDOW) {
    rateLimitStore.set(ip, { start: now, count: 1 });
    return next();
  }

  record.count++;
  if (record.count > RATE_LIMIT_MAX) {
    return res.status(429).json({ error: 'Too many requests. Please try again later.' });
  }
  next();
}

// Middleware
app.use(cors({
  origin: ['http://localhost:5173', 'http://localhost:3000'],
  methods: ['GET', 'POST'],
  credentials: true,
}));
app.use(rateLimit);
app.use(express.json({ limit: '50mb' }));
app.use(express.raw({ type: 'application/octet-stream', limit: '50mb' }));

// Health check
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: Date.now() });
});

// Ping endpoint - returns timestamp for latency calculation
app.get('/api/ping', (req, res) => {
  res.json({ timestamp: Date.now() });
});

// Download endpoint - generates random data of specified size
app.get('/api/download', (req, res) => {
  const size = Math.min(parseInt(req.query.size) || 1048576, 26214400); // Max 25MB
  const cacheBuster = req.query.cb || Date.now();

  res.set({
    'Content-Type': 'application/octet-stream',
    'Content-Length': size,
    'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
    'Pragma': 'no-cache',
    'Expires': '0',
    'X-Cache-Buster': cacheBuster,
  });

  // Stream random data in chunks for better performance
  const chunkSize = 65536; // 64KB chunks
  let remaining = size;

  function sendChunk() {
    while (remaining > 0) {
      const currentChunk = Math.min(chunkSize, remaining);
      const buffer = crypto.randomBytes(currentChunk);
      const canContinue = res.write(buffer);
      remaining -= currentChunk;

      if (!canContinue) {
        res.once('drain', sendChunk);
        return;
      }
    }
    res.end();
  }

  sendChunk();
});

// Upload endpoint - receives data and measures speed
app.post('/api/upload', (req, res) => {
  // express.raw() has already parsed the body into req.body as a Buffer
  const bytesReceived = req.body ? req.body.length : 0;
  res.json({
    bytesReceived,
    timestamp: Date.now(),
  });
});

// IP info endpoint
app.get('/api/ip-info', async (req, res) => {
  try {
    const clientIP = req.headers['x-forwarded-for'] || req.connection.remoteAddress || '127.0.0.1';
    // Clean the IP
    const ip = clientIP.replace('::ffff:', '').split(',')[0].trim();

    res.json({
      ip: ip === '127.0.0.1' || ip === '::1' ? 'Local Development' : ip,
      timestamp: Date.now(),
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to get IP info' });
  }
});

// ===== HISTORY ENDPOINTS (MongoDB) =====

// Get all history
app.get('/api/history', async (req, res) => {
  try {
    if (!MONGODB_URI) {
      return res.json([]);
    }
    const history = await History.find().sort({ timestamp: -1 }).limit(50);
    res.json(history.map(item => ({
      id: item._id,
      timestamp: item.timestamp,
      download: item.download,
      upload: item.upload,
      ping: item.ping,
      jitter: item.jitter,
      packetLoss: item.packetLoss
    })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

// Add speed test result to history
app.post('/api/history', async (req, res) => {
  try {
    if (!MONGODB_URI) {
      return res.json({ error: 'MongoDB connection not configured' });
    }
    const { download, upload, ping, jitter, packetLoss } = req.body;
    const newItem = new History({ download, upload, ping, jitter, packetLoss });
    await newItem.save();

    const history = await History.find().sort({ timestamp: -1 }).limit(50);
    res.json(history.map(item => ({
      id: item._id,
      timestamp: item.timestamp,
      download: item.download,
      upload: item.upload,
      ping: item.ping,
      jitter: item.jitter,
      packetLoss: item.packetLoss
    })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to save history' });
  }
});

// Delete specific test result
app.delete('/api/history/:id', async (req, res) => {
  try {
    if (!MONGODB_URI) {
      return res.json({ error: 'MongoDB connection not configured' });
    }
    await History.findByIdAndDelete(req.params.id);

    const history = await History.find().sort({ timestamp: -1 }).limit(50);
    res.json(history.map(item => ({
      id: item._id,
      timestamp: item.timestamp,
      download: item.download,
      upload: item.upload,
      ping: item.ping,
      jitter: item.jitter,
      packetLoss: item.packetLoss
    })));
  } catch (error) {
    res.status(500).json({ error: 'Failed to delete history item' });
  }
});

// Clear all test results
app.delete('/api/history', async (req, res) => {
  try {
    if (!MONGODB_URI) {
      return res.json([]);
    }
    await History.deleteMany({});
    res.json([]);
  } catch (error) {
    res.status(500).json({ error: 'Failed to clear history' });
  }
});

// Jitter test endpoint - returns precise timestamps
app.get('/api/jitter', (req, res) => {
  const hrtime = process.hrtime.bigint();
  res.json({
    timestamp: Date.now(),
    hrtimestamp: hrtime.toString(),
  });
});

// ===== OOKLA SPEEDTEST CLI ENDPOINT =====
let speedtestRunning = false;

app.get('/api/speedtest', (req, res) => {
  if (speedtestRunning) {
    return res.status(429).json({ error: 'A speed test is already in progress. Please wait.' });
  }

  speedtestRunning = true;
  res.setTimeout(120000); // 2 minute timeout for the full test

  const args = [
    '--accept-license',
    '--accept-gdpr',
    '--format=json',
  ];

  // Optional: specify a server by ID
  if (req.query.serverId) {
    args.push(`--server-id=${req.query.serverId}`);
  }

  console.log('⚡ Starting Ookla Speedtest...');

  execFile(SPEEDTEST_BIN, args, { timeout: 120000 }, (error, stdout, stderr) => {
    speedtestRunning = false;

    if (error) {
      console.error('Speedtest CLI error:', error.message);
      if (stderr) console.error('stderr:', stderr);
      return res.status(500).json({
        error: 'Speed test failed',
        message: error.message,
      });
    }

    try {
      const raw = JSON.parse(stdout);

      // Convert bandwidth from bytes/sec to Mbps
      // Ookla returns bandwidth in bytes per second
      const result = {
        download: {
          bandwidth: raw.download?.bandwidth || 0,
          mbps: Math.round(((raw.download?.bandwidth || 0) * 8) / 1_000_000 * 100) / 100,
          bytes: raw.download?.bytes || 0,
          elapsed: raw.download?.elapsed || 0,
        },
        upload: {
          bandwidth: raw.upload?.bandwidth || 0,
          mbps: Math.round(((raw.upload?.bandwidth || 0) * 8) / 1_000_000 * 100) / 100,
          bytes: raw.upload?.bytes || 0,
          elapsed: raw.upload?.elapsed || 0,
        },
        ping: {
          latency: Math.round((raw.ping?.latency || 0) * 100) / 100,
          jitter: Math.round((raw.ping?.jitter || 0) * 100) / 100,
          low: Math.round((raw.ping?.low || 0) * 100) / 100,
          high: Math.round((raw.ping?.high || 0) * 100) / 100,
        },
        packetLoss: raw.packetLoss != null ? Math.round(raw.packetLoss * 100) / 100 : 0,
        isp: raw.isp || 'Unknown',
        server: {
          name: raw.server?.name || 'Unknown',
          location: raw.server?.location || '',
          country: raw.server?.country || '',
          host: raw.server?.host || '',
          id: raw.server?.id || 0,
        },
        result: {
          url: raw.result?.url || '',
        },
        interface: {
          externalIp: raw.interface?.externalIp || '',
          internalIp: raw.interface?.internalIp || '',
          name: raw.interface?.name || '',
          isVpn: raw.interface?.isVpn || false,
        },
        timestamp: new Date().toISOString(),
      };

      console.log(`✅ Speedtest complete: ↓${result.download.mbps} Mbps ↑${result.upload.mbps} Mbps 🏓${result.ping.latency}ms`);
      res.json(result);
    } catch (parseErr) {
      console.error('Failed to parse speedtest output:', parseErr.message);
      console.error('Raw output:', stdout);
      res.status(500).json({
        error: 'Failed to parse speed test results',
        message: parseErr.message,
      });
    }
  });
});

// Clean up rate limit store periodically
setInterval(() => {
  const now = Date.now();
  for (const [ip, record] of rateLimitStore.entries()) {
    if (now - record.start > RATE_LIMIT_WINDOW) {
      rateLimitStore.delete(ip);
    }
  }
}, RATE_LIMIT_WINDOW);

if (require.main === module) {
  app.listen(PORT, () => {
    console.log(`⚡ Speed Test Server running on port ${PORT}`);
    console.log(`   Health: http://localhost:${PORT}/api/health`);
  });
}

module.exports = app;
