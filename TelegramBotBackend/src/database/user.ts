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