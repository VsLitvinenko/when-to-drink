import { Router } from 'express';
import { voteGetHandle, voteGetUserHandle, votePostHandle } from '../handlers/votes';

export const votesRouter = Router();

votesRouter.post('/', votePostHandle);
votesRouter.get('/', voteGetHandle);
votesRouter.get('/user', voteGetUserHandle);