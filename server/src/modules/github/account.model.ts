import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGitHubAccount extends Document {
  userId: Types.ObjectId;
  githubUserId: string;
  username: string;
  avatarUrl: string;
  profileUrl: string;
  accessToken: string;
  refreshToken?: string;
  tokenExpiresAt?: Date;
  scopes: string[];
  connectedAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

const gitHubAccountSchema = new Schema<IGitHubAccount>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    githubUserId: { type: String, required: true, unique: true },
    username: { type: String, required: true, trim: true },
    avatarUrl: { type: String, default: '' },
    profileUrl: { type: String, default: '' },
    accessToken: { type: String, required: true, select: false },
    refreshToken: { type: String, select: false },
    tokenExpiresAt: { type: Date },
    scopes: { type: [String], default: [] },
    connectedAt: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

export const GitHubAccountModel = mongoose.model<IGitHubAccount>(
  'GitHubAccount',
  gitHubAccountSchema,
);
