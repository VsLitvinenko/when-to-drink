import { initTgBot, stopTgBot } from './telegram';
import { initServer } from './server';
import { logger } from './logs';
import { env } from './env';
import mongoose from 'mongoose';
import http from 'http';


mongoose.Promise = Promise;

const DB_CONNECT_ATTEMPTS = 10;
const DB_CONNECT_RETRY_DELAY_MS = 3000;

let server: http.Server | null = null;

const connectToDb = async (attempt = 1): Promise<void> => {
  try {
    await mongoose.connect(env.dbConnection(), {
      serverSelectionTimeoutMS: DB_CONNECT_RETRY_DELAY_MS,
    });
  } catch (err) {
    logger.error(`Mongo connection attempt ${attempt}/${DB_CONNECT_ATTEMPTS} failed`, err);

    if (attempt >= DB_CONNECT_ATTEMPTS) {
      throw err;
    }

    await new Promise((resolve) => setTimeout(resolve, DB_CONNECT_RETRY_DELAY_MS));
    return connectToDb(attempt + 1);
  }
};

const shutdown = async (signal: string): Promise<void> => {
  logger.info(`${signal} received, shutting down`);

  try {
    await stopTgBot();
  } catch (err) {
    logger.error('Cannot stop telegram bot polling', err);
  }

  try {
    if (server) {
      await new Promise<void>((resolve) => server!.close(() => resolve()));
    }
  } catch (err) {
    logger.error('Cannot close http server', err);
  }

  try {
    await mongoose.disconnect();
  } catch (err) {
    logger.error('Cannot disconnect from mongo', err);
  }

  process.exit(0);
};

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

const start = async (): Promise<void> => {
  await connectToDb();
  logger.info('mongo connected');

  await initTgBot();
  server = initServer();

  logger.info(`APP INIT SUCCESSFULLY (env=${env.nodeEnv()}, version=${env.appVersion()})`);
};

start().catch((err) => {
  logger.error('APP INIT ERROR', err);
  process.exit(1);
});
