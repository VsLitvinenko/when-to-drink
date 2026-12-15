import { eventAvatarDeleteHandle, eventAvatarGetHandle, eventAvatarPostHandle, userAvatarGetHandle } from '../handlers/avatars';
import { Router } from 'express';
import multer from 'multer';

const avatarFileSize = 2 * 1024 * 1024;
const avatarMimeTypes = new Set(['image/jpeg', 'image/png', 'image/webp']);

const uploadAvatar = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: avatarFileSize, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!avatarMimeTypes.has(file.mimetype)) {
      return cb(new Error('Unsupported avatar type, use jpeg, png or webp'));
    }
    return cb(null, true);
  },
}).single('avatar');


// public routes, must be mounted before auth middleware
// because <img> cannot send Authorization header
export const avatarsRouter = Router();
avatarsRouter.get('/:publicId', eventAvatarGetHandle);
avatarsRouter.get('/tg/:userId', userAvatarGetHandle);


export const eventAvatarsRouter = Router();
eventAvatarsRouter.post('/:id/avatar', uploadAvatar, eventAvatarPostHandle);
eventAvatarsRouter.delete('/:id/avatar', eventAvatarDeleteHandle);
