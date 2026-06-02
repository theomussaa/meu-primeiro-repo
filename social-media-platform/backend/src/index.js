import './config/env.js';
import express from 'express';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import { env } from './config/env.js';

import instagramRouter from './routes/instagram.js';
import aiRouter from './routes/ai.js';
import dashboardRouter from './routes/dashboard.js';

const app = express();

// ──────────────────────────────────────────
// Middleware global
// ──────────────────────────────────────────
app.use(cors({
  origin: env.frontendUrl,
  credentials: true,
}));

app.use(express.json({ limit: '10mb' }));

// Rate limiting: 100 reqs/15min por IP
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Demasiados pedidos. Tenta novamente em 15 minutos.' },
}));

// Rate limiting específico para IA: 20 reqs/min
app.use('/api/ai', rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: 'Limite de pedidos IA atingido. Aguarda 1 minuto.' },
}));

// ──────────────────────────────────────────
// Rotas
// ──────────────────────────────────────────
app.get('/health', (_, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

app.use('/api/instagram', instagramRouter);
app.use('/api/ai', aiRouter);
app.use('/api/dashboard', dashboardRouter);

// ──────────────────────────────────────────
// Erro global
// ──────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('Erro não tratado:', err);
  res.status(500).json({ error: 'Erro interno do servidor' });
});

app.listen(env.port, () => {
  console.log(`✅ Servidor iniciado em http://localhost:${env.port}`);
  console.log(`📱 Frontend esperado em ${env.frontendUrl}`);
});
