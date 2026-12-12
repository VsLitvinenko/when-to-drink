import { avatarsRouter, eventAvatarsRouter, eventsRouter, resultsRouter, utilsRouter, votesRouter } from './routes';
import { authMiddleware, dbUserMiddleware, errorHandleMiddleware } from './middlewares';
import { env } from './env';
import compression from 'compression';
import bodyParser from 'body-parser';
import express from 'express';
import http from 'http';
import cors from 'cors';


const app = express();

export const initServer = () => {
  app.use(cors({ credentials: true }));
  app.use(compression());
  app.use(bodyParser.json());

  // health check
  app.post('/health', (req, res) => {
    console.log('health check');
    res.json({ health: true });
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
  server.listen(env.port());
}