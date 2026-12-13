import { mkdirSync } from 'fs';
import winston from 'winston';
import { env } from './env';

const { combine, timestamp, json, errors } = winston.format;
const folder = env.logFolder();

const transports: winston.transport[] = [new winston.transports.Console()];
const exceptionHandlers: winston.transport[] = [new winston.transports.Console()];
const rejectionHandlers: winston.transport[] = [new winston.transports.Console()];

// File transports are optional: in docker logs are collected from stdout
if (folder) {
  mkdirSync(folder, { recursive: true });
  transports.push(new winston.transports.File({ filename: `${folder}/standard.log` }));
  exceptionHandlers.push(new winston.transports.File({ filename: `${folder}/exception.log` }));
  rejectionHandlers.push(new winston.transports.File({ filename: `${folder}/reject.log` }));
}

export const logger = winston.createLogger({
  level: env.logLevel() ?? 'info',
  format: combine(timestamp(), errors({ stack: true }), json()),
  transports,
  exceptionHandlers,
  rejectionHandlers,
});

export const createLogChild = (type: string, val: string) => {
  return logger.child({ [type]: val });
};
