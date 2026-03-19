import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { initializeDatabase } from './database.js';
import { initializeWebSocket } from './websocket.js';
import workflowRouter from './routes/workflowRoutes.js';
import executionRouter from './routes/executionRoutes.js';
import { NotFoundError, ValidationError } from './errors.js';

const PORT = process.env.PORT || 3500;

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.use('/api/workflows', workflowRouter);
app.use('/api', executionRouter);

app.use((err, _req, res, _next) => {
  if (err instanceof ValidationError) {
    return res.status(err.statusCode).json({
      error: err.message,
      fieldErrors: err.fieldErrors,
    });
  }

  if (err instanceof NotFoundError) {
    return res.status(err.statusCode).json({
      error: err.message,
    });
  }

  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

initializeDatabase();

const httpServer = createServer(app);
initializeWebSocket(httpServer);

httpServer.listen(PORT, () => {
  console.log(`FlowForge server running on http://localhost:${PORT}`);
});

export default app;
