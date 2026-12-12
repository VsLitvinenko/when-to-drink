import { addMemberToEvent, addVoteToEvent, removeVoteFromEvent } from './uevent';
import { IUserDb } from './user';
import mongoose from 'mongoose';


export const UVoteSchema = new mongoose.Schema({
  user: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: 'User',
    required: true,
  },
  event: {
    type: mongoose.SchemaTypes.ObjectId,
    ref: 'UEvent',
    required: true,
  },
  dates: {
    required: true,
    type: [{
      voteType: {
        type: String,
        enum: ['ready', 'maybe', 'time'],
        default: 'ready',
      },
      date: { type: Date, required: true },
      start: Date,
      end: Date,
    }],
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

UVoteSchema.pre('save', function() {
  this.updatedAt = new Date();
});

UVoteSchema.post('save', async function(doc) {
  // add vote push only unique vote ids
  await addVoteToEvent(doc.event, doc._id);
  // voter is automatically a member, in case they voted before joining
  await addMemberToEvent(doc.event, doc.user);
});

UVoteSchema.post('findOneAndDelete', async function(doc) {
  if (!doc) { return; }
  await removeVoteFromEvent(doc.event, doc._id);
});

export const UVoteModel = mongoose.model('UVote', UVoteSchema);

export interface IVote {
  user: any;
  event: any;
  dates: Array<{
    date: string;
    voteType: string;
    start?: string;
    end?: string;
  }>;
};

export interface IVoteDb extends IVote {
  _id: any;
  createdAt: Date;
  updatedAt: Date;
};

export interface IVoteUserDb extends IVoteDb {
  user: IUserDb;
}

export type PVote = Omit<IVote, 'user' | 'event'>;

export const getVoteById = (id: any) => UVoteModel.findById(id);
export const getVotesByUser = (user: any) => UVoteModel.find({ user });
export const getVotesByEvent = (event: any) => UVoteModel.find({ event });
export const deleteVotesByEvent = (event: any) => UVoteModel.deleteMany({ event });
export const createVote = (val: IVote) => new UVoteModel(val).save().then((vote) => vote.toObject());

export const isVoteExist = (user: any, event: any) =>
  UVoteModel.exists({ user, event }).then((exist) => exist?._id);

export const isEventDateVoted = (event: any, date: Date) =>
  UVoteModel.exists({ event, 'dates.date': date }).then((exist) => exist?._id);

export const deleteVoteByUser = async (eventId: any, userId: any) => {
  const vote = await UVoteModel.findOneAndDelete({ event: eventId, user: userId });
  return vote ?? null;
};

export const updateVote = (id: any, val: PVote) =>
  UVoteModel.findByIdAndUpdate(id, val, { returnDocument: 'after' })
    .then((vote) => vote?.save())
    .then((vote) => vote?.toObject());