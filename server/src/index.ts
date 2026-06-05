import express from 'express';
import cors from 'cors';
import path from 'path';
import { fileURLToPath } from 'url';
import { existsSync } from 'fs';
import { authRouter, authMiddleware } from './auth';
import { createBroker } from './broker';
import type { AuthRequest } from './types';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = parseInt(process.env.PORT || '3000', 10);

// Middleware
app.use(cors());
app.use(express.json());

// Auth routes
app.use('/api/auth', authRouter);

// Start the MQTT broker
const { getConnectedClients } = createBroker();

// Broker status endpoint (protected)
app.get('/api/broker/status', authMiddleware, (req: AuthRequest, res) => {
  res.json({
    connected_clients: getConnectedClients(),
    uptime: process.uptime(),
  });
});

// Serve static files in production
const clientDistPath = path.join(__dirname, '..', '..', '..', 'client', 'dist');

if (process.env.NODE_ENV !== 'development' && existsSync(clientDistPath)) {
  app.use(express.static(clientDistPath));

  // SPA catch-all: serve index.html for any non-API route
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

// Start Express server
app.listen(PORT, () => {
  console.log(`[Server] Express API running on http://localhost:${PORT}`);
  console.log(`[Server] Environment: ${process.env.NODE_ENV || 'production'}`);
  console.log(`[Server] MQTT TCP broker on port 1883`);
  console.log(`[Server] MQTT WebSocket broker on port 8080`);
});
