import mongoose from 'mongoose';

export const UserSchema = new mongoose.Schema({
  tgId: {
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
  username: String,
  firstName: String,
  lastName: String,
  photoUrl: String,
  tgLanguageCode: String,
  botStartedAt: Date,
  allowsWriteToPm: {
    type: Boolean,
    required: false,
  },
});

UserSchema.pre('save', function() {
  this.updatedAt = new Date();
});

UserSchema.virtual('fullName').get(function() {
  return `${this.firstName} ${this.lastName}`;
});

export const UserModel = mongoose.model('User', UserSchema);

export interface IUser {
  tgId: number;
  username?: string;
  firstName?: string;
  lastName?: string;
  photoUrl?: string;
  tgLanguageCode?: string;
  allowsWriteToPm?: boolean;
  botStartedAt?: Date;
};

export interface IUserDb extends IUser {
  _id: any;
  createdAt: Date;
  updatedAt: Date;
};

export type PUser = Partial<IUser>;

export const getUserById = (id: any) => UserModel.findById(id);
export const getUserByTgId = (tgId: number) => UserModel.findOne({ tgId });
export const isTgUserExist = (tgId: number) => UserModel.exists({ tgId }).then((exist) => exist?._id);
export const createUser = (val: IUser) => new UserModel(val).save().then((user) => user.toObject());

// Avatar is served through the backend (Bot API source) so clients never touch t.me.
export const getUserAvatarUrl = (u: Pick<IUserDb, '_id'>) => `/api/avatars/tg/${u._id}`;

export const updateUser = (id: any, val: PUser) =>
  UserModel.findByIdAndUpdate(id, val, { returnDocument: 'after' })
    .then((user) => user?.save())
    .then((user) => user?.toObject());

// Creates or updates a user coming from telegram updates (e.g. /start),
// when the record may not exist yet. Returns the plain user object.
export const upsertUser = (tgUser: IUser, patch: PUser = {}) => {
  const values = Object.fromEntries(
    Object.entries({ ...tgUser, ...patch })
      .filter(([, value]) => value !== undefined)
  );
  return UserModel.findOneAndUpdate(
    { tgId: tgUser.tgId },
    { $set: { ...values, updatedAt: new Date() } },
    { upsert: true, returnDocument: 'after', setDefaultsOnInsert: true }
  ).then((user) => user?.toObject());
};

// Stores whether the bot is able to message the user.
export const setUserWriteAccess = (tgId: number, allowed: boolean) =>
  UserModel.findOneAndUpdate(
    { tgId },
    { $set: { allowsWriteToPm: allowed, updatedAt: new Date() } },
    { returnDocument: 'after' }
  ).then((user) => user?.toObject());