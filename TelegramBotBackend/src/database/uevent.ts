import mongoose from 'mongoose';
import { deleteVotesByEvent } from './uvote';
import { deleteEventAvatarByEvent } from './eavatar';

export const UEventSchema = new mongoose.Schema({
  creator: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
  },
  name: {
    type: String,
    required: true,
  },
  starts: {
    type: Date,
    required: true,
  },
  ends: {
    type: Date,
    required: true,
  },
  specifyDaysOfWeek: {
    type: Boolean,
    default: () => false,
  },
  isoDaysOfWeek: [Number],
  description: String,
  avatarUrl: String,
  notificationCooldown: Date,
  resultDate: Date,
  votes: {
    type: [{
      type: mongoose.SchemaTypes.ObjectId,
      ref: 'UVote',
    }],
    default: () => ([] as any[]),
  },
  members: {
    type: [{
      type: mongoose.SchemaTypes.ObjectId,
      ref: 'User',
    }],
    default: () => ([] as any[]),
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

UEventSchema.pre('save', function() {
  this.updatedAt = new Date();
});

UEventSchema.post('findOneAndDelete', async function(doc) {
  if (!doc) {  return; }
  await deleteVotesByEvent(doc._id);
  await deleteEventAvatarByEvent(doc._id);
});

export const UEventModel = mongoose.model('UEvent', UEventSchema);

export interface IEvent {
  creator: any;
  name: string;
  starts: string;
  ends: string;
  specifyDaysOfWeek: boolean;
  isoDaysOfWeek?: number[];
  description?: string;
  avatarUrl?: string | null;
  notificationCooldown?: string,
  resultDate?: string | null;
}

export interface IEventDb extends IEvent {
  _id: any;
  createdAt: Date;
  updatedAt: Date;
  votes: any[];
  members: any[];
}

export type PEvent = Partial<IEvent>;

export const getEventById = (id: any) => UEventModel.findById(id);
export const getEventsByCreator = (creator: any) => UEventModel.find({ creator });

export const getActiveEventsByMember = (member: any) => UEventModel
	.find({ members: member, ends: { $gt: new Date() } })
	.sort({ ends: 1 });

export const isEventExist = (id: any) => UEventModel.exists({ _id: id }).then((exist) => exist?._id);
export const deleteEventById = (id: any) => UEventModel.findByIdAndDelete(id);

export const createEvent = (val: IEvent) =>
  new UEventModel({ ...val, members: [val.creator] })
    .save()
    .then((uEvent) => uEvent.toObject());

export const updateEvent = (id: any, val: PEvent) =>
  UEventModel.findByIdAndUpdate(id, val, { returnDocument: 'after' })
    .then((event) => event?.save())
    .then((event) => event?.toObject());

export const setEventNotificationCooldown = (id: any, date?: Date)  => {
  const notificationCooldownMs = 1000 * 60 * 60;
  const cooldownDate = date ?? new Date(Date.now() + notificationCooldownMs);
  return UEventModel.updateOne(
    { _id: id },
    { notificationCooldown: cooldownDate }
  ).then(() => cooldownDate);
}

export const setEventResultDate = (id: any, date: Date | null) =>
  UEventModel.updateOne(
    { _id: id },
    date ? { $set: { resultDate: date } } : { $unset: { resultDate: 1 } }
  );

export const addVoteToEvent = (eventId: any, voteId: any) =>
  UEventModel.updateOne(
    { _id: eventId },
    { $addToSet: { votes: voteId } }
  );

export const addMemberToEvent = (eventId: any, userId: any) =>
  UEventModel.updateOne(
    { _id: eventId },
    { $addToSet: { members: userId } }
  );

export const removeMemberFromEvent = (eventId: any, userId: any) =>
  UEventModel.updateOne(
    { _id: eventId },
    { $pull: { members: userId } }
  );

export const removeVoteFromEvent = (eventId: any, voteId: any) =>
  UEventModel.updateOne(
    { _id: eventId },
    { $pull: { votes: voteId } }
  );


