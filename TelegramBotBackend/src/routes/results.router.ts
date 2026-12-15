import { resultGetHandle, resultNotifyHandle, resultSelectDateHandle } from '../handlers/results';
import { Router } from 'express';

export const resultsRouter = Router();

resultsRouter.get('/', resultGetHandle);
resultsRouter.post('/select-date/:id', resultSelectDateHandle);
resultsRouter.post('/notify/:id', resultNotifyHandle);
