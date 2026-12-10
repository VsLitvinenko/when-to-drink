import mongoose from 'mongoose';
import { updateEvent } from './uevent';

export const EventAvatarSchema = new mongoose.Schema({
  event: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: 'UEvent',
    required: true,
    unique: true,
  },
  publicId: {
    type: String,
    required: true,
    unique: true,
  },
  data: {
    type: Buffer,
    required: true,
  },
  contentType: {
    type: String,
    required: true,
  },
  size: {
    type: Number,
    required: true,
  },
  createdAt: {
    type: Date,
    immutable: true,
    default: () => new Date(),
  },
  updatedAt: {
    type: Date,
    default: () => new Date(),
  },
});

EventAvatarSchema.pre('save', function() {
  this.updatedAt = new Date();
});

EventAvatarSchema.post('save', async function(doc) {
  const avatarUrl = getAvatarUrl(doc);
  await updateEvent(doc.event, { avatarUrl });
});

EventAvatarSchema.post('findOneAndDelete', async function(doc) {
  if (!doc) { return; }
  console.log('EventAvatarSchema POST findOneAndDelete');
  await updateEvent(doc.event, { avatarUrl: undefined });
});

export const EventAvatarModel = mongoose.model('EAvatar', EventAvatarSchema);

export interface IEventAvatar {
  event: any;
  publicId: string;
  data: Buffer;
  contentType: string;
  size: number;
};

export interface IEventAvatarDb extends IEventAvatar {
  _id: any;
  createdAt: Date;
  updatedAt: Date;
};

export const getEventAvatarById = (id: any) => EventAvatarModel.findById(id);
export const getEventAvatarByEvent = (event: any) => EventAvatarModel.findOne({ event });
export const getEventAvatarByPublicId = (publicId: string) => EventAvatarModel.findOne({ publicId });


export const createEventAvatar = (val: IEventAvatar) =>
  new EventAvatarModel(val).save().then((avatar) => avatar.toObject());

export const deleteEventAvatarByEvent = (event: any) =>
  EventAvatarModel.findOneAndDelete({ event }).then((avatar) => avatar?.toObject());

export const updateEventAvatar = (id: any, val: Partial<Omit<IEventAvatar, 'event'>>) =>
  EventAvatarModel.findByIdAndUpdate(id, val, { new: true })
    .then((avatar) => avatar?.save())
    .then((avatar) => avatar?.toObject());

export const upsertEventAvatar = (event: any, val: Omit<IEventAvatar, 'event'>) =>
  EventAvatarModel.findOneAndUpdate(
    { event },
    { ...val, event },
    { new: true, upsert: true }
  )
    .then((avatar) => avatar?.save())
    .then((avatar) => avatar?.toObject());


export const getAvatarUrl = (i: Pick<IEventAvatar, 'publicId'>) => `/api/avatars/${i.publicId}`;
