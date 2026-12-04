import { eventDeleteHandle, eventGetInfoHandle, eventGetUsersHandle, eventJoinHandle, eventLeaveHandle, eventPatchHandle, eventPostHandle } from '../handlers/events';
import { Router } from 'express';

export const eventsRouter = Router();

eventsRouter.post('/', eventPostHandle);
eventsRouter.patch('/:id', eventPatchHandle);
eventsRouter.delete('/:id', eventDeleteHandle);
eventsRouter.post('/join/:id', eventJoinHandle);
eventsRouter.post('/leave/:id', eventLeaveHandle);
eventsRouter.get('/info/:id', eventGetInfoHandle);
eventsRouter.get('/users/:id', eventGetUsersHandle);
