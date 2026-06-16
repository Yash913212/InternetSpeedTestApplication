# ⚡ SpeedPulse — Internet Speed Tester

A production-quality Internet Speed Test application with premium glassmorphism UI, real-time analytics, and accurate network measurements.

![SpeedPulse](https://img.shields.io/badge/React-19-blue) ![Node](https://img.shields.io/badge/Node.js-Express-green) ![Tailwind](https://img.shields.io/badge/Tailwind_CSS-4-blue)

## Features

- **Download Speed** — Multi-sample measurement with cache busting
- **Upload Speed** — Real blob upload with accurate timing
- **Ping Latency** — Multiple samples with min/max/avg
- **Jitter** — Latency variation calculation
- **Packet Loss** — Estimated through request failures
- **ISP & IP Detection** — Automatic network identification
- **Connection Type** — WiFi, Ethernet, 4G/5G detection
- **Test History** — Persistent localStorage with search/sort/delete
- **Performance Charts** — Chart.js line graphs with hover tooltips
- **Dark/Light Theme** — System detection + manual toggle
- **Animated Background** — Canvas API particle network
- **Speedometer Gauge** — Canvas-drawn with gradient arcs & glow

## Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 19, Vite, Tailwind CSS 4 |
| Animation | Framer Motion, Canvas API |
| Charts | Chart.js + react-chartjs-2 |
| Icons | React Icons (Heroicons v2) |
| HTTP | Axios |
| Backend | Node.js, Express.js |
| Security | CORS, Rate Limiting |

## Quick Start

### 1. Install Dependencies

```bash
# Frontend
npm install

# Backend
cd server && npm install && cd ..
```

### 2. Run Development

```bash
# Run both frontend + backend
npm run dev:all

# Or separately:
npm run server    # Backend on :3001
npm run dev       # Frontend on :5173
```

### 3. Open Browser

Visit [http://localhost:5173](http://localhost:5173)

## Project Structure

```
├── server/
│   ├── index.js          # Express API (ping, download, upload, jitter)
│   ├── package.json
│   └── .env
├── src/
│   ├── components/
│   │   ├── Header.jsx           # Logo + theme toggle
│   │   ├── Speedometer.jsx      # Canvas gauge
│   │   ├── StatCard.jsx         # Glassmorphism metric card
│   │   ├── SpeedChart.jsx       # Chart.js line chart
│   │   ├── HistoryTable.jsx     # Sortable history table
│   │   ├── NetworkInfo.jsx      # ISP/IP/connection info
│   │   └── NetworkBackground.jsx # Particle animation
│   ├── context/
│   │   └── ThemeContext.jsx     # Dark/light theme
│   ├── services/
│   │   └── speedTest.js         # Test algorithms + history
│   ├── hooks/
│   ├── utils/
│   ├── assets/
│   ├── App.jsx
│   ├── main.jsx
│   └── index.css               # Design system + Tailwind
├── index.html
├── vite.config.js
├── package.json
├── .env
└── README.md
```

## How It Works

### Ping Test
Sends 12 HTTP requests to `/api/ping`, measures round-trip time via `performance.now()`, trims outliers, and averages.

### Download Test
Downloads 6 random byte buffers (256KB → 8MB) from `/api/download` with cache-busting headers. Calculates weighted average Mbps.

### Upload Test
Generates random blobs (128KB → 4MB) via `crypto.getRandomValues()` and uploads to `/api/upload`. Measures total throughput.

### Jitter
Calculates average absolute difference between consecutive ping latencies.

### Packet Loss
Percentage of failed requests out of total ping samples.

## Production Deployment

### Build Frontend
```bash
npm run build
```

### Serve with Express
The built frontend can be served by the Express server. Add static file serving:
```js
app.use(express.static('dist'));
```

### Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | `3001` | Backend server port |
| `VITE_API_URL` | `http://localhost:3001` | API base URL |

## Accessibility

- Full keyboard navigation
- ARIA labels on all interactive elements
- Screen reader support
- High contrast compatible

## License

MIT
