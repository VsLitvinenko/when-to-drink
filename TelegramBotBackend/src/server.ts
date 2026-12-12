import { avatarsRouter, eventAvatarsRouter, eventsRouter, resultsRouter, utilsRouter, votesRouter } from './routes';
import { authMiddleware, dbUserMiddleware, errorHandleMiddleware } from './middlewares';
import { logger } from './logs';
import { env } from './env';
import compression from 'compression';
import bodyParser from 'body-parser';
import express from 'express';
import mongoose from 'mongoose';
import http from 'http';
import cors from 'cors';


const app = express();

const healthPayload = () => ({
  health: true,
  version: env.appVersion(),
  db: mongoose.connection.readyState === 1,
});

export const initServer = (): http.Server => {
  app.use(cors({ credentials: true }));
  app.use(compression());
  app.use(bodyParser.json());

  // health check
  app.get('/health', (req, res) => {
    res.json(healthPayload());
  });

  app.post('/health', (req, res) => {
    res.json(healthPayload());
  });

  // images rote
  app.use('/api/avatars', avatarsRouter);

  app.use(authMiddleware);
  app.use(dbUserMiddleware);

  // routes
  app.use('/api/events', eventsRouter);
  app.use('/api/events', eventAvatarsRouter);

  app.use('/api/votes', votesRouter);
  app.use('/api/results', resultsRouter);
  app.use('/api/utils', utilsRouter);

  // error handler
  app.use(errorHandleMiddleware);

  const server = http.createServer(app);
  server.listen(env.port(), '0.0.0.0', () => {
    logger.info(`HTTP server listening on 0.0.0.0:${env.port()}`);
  });

  return server;
};
