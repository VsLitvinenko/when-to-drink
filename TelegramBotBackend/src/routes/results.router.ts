import { resultGetHandle, resultSelectDateHandle } from '../handlers/results';
import { Router } from 'express';

export const resultsRouter = Router();

resultsRouter.get('/', resultGetHandle);
resultsRouter.post('/select-date/:id', resultSelectDateHandle);
