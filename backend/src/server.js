require('dotenv').config();
const http = require('http');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const { Server } = require('socket.io');

const { checkDbConnection } = require('./config/db');
const authRoutes = require('./modules/auth/auth.routes');
const catalogRoutes = require('./modules/catalog/catalog.routes');

const PORT = Number(process.env.PORT || 4000);
const CORS_ORIGIN = process.env.CORS_ORIGIN || '*';

const app = express();
const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: CORS_ORIGIN === '*' ? '*' : CORS_ORIGIN.split(','), methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'] },
});

app.use(helmet());
app.use(cors({ origin: CORS_ORIGIN === '*' ? true : CORS_ORIGIN.split(',') }));
app.use(express.json({ limit: '5mb' }));

// Healthcheck (bao gom trang thai ket noi Supabase PostgreSQL)
app.get('/api/health', async (req, res) => {
  const dbStatus = await checkDbConnection();
  res.status(dbStatus.ok ? 200 : 503).json({
    status: dbStatus.ok ? 'OK' : 'DEGRADED',
    service: 'T07 Fleet Backend (Express + Supabase PostgreSQL)',
    phase: 1,
    database: dbStatus,
    time: new Date().toISOString(),
  });
});

// Pha 1 routes: Auth/JWT + Catalog (Units, Vehicles, Drivers)
app.use('/api/auth', authRoutes);
app.use('/api', catalogRoutes);

io.on('connection', (socket) => {
  console.log(`[Socket.IO] Client connected: ${socket.id}`);
});

if (require.main === module) {
  server.listen(PORT, () => {
    console.log(`============================================================`);
    console.log(`  BACKEND T07 (PHA 1 - SUPABASE PG) DANG CHAY: :${PORT}`);
    console.log(`============================================================`);
  });
}

module.exports = { app, server, io };
