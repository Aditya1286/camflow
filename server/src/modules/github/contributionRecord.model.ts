import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IContributionRecord extends Document {
  projectId: Types.ObjectId;
  userId?: Types.ObjectId;
  githubUsername: string;
  commitsCount: number;
  prsCreated: number;
  prsMerged: number;
  reviewsCount: number;
  issuesResolved: number;
  additions: number;
  deletions: number;
  filesChanged: number;
  lastActivityAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const contributionRecordSchema = new Schema<IContributionRecord>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', index: true },
    githubUsername: { type: String, required: true },
    commitsCount: { type: Number, default: 0 },
    prsCreated: { type: Number, default: 0 },
    prsMerged: { type: Number, default: 0 },
    reviewsCount: { type: Number, default: 0 },
    issuesResolved: { type: Number, default: 0 },
    additions: { type: Number, default: 0 },
    deletions: { type: Number, default: 0 },
    filesChanged: { type: Number, default: 0 },
    lastActivityAt: { type: Date },
  },
  { timestamps: true },
);

contributionRecordSchema.index({ projectId: 1, githubUsername: 1 }, { unique: true });

export const ContributionRecordModel = mongoose.model<IContributionRecord>(
  'ContributionRecord',
  contributionRecordSchema,
);
