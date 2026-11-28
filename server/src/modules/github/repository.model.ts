import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGitHubRepository extends Document {
  projectId: Types.ObjectId;
  connectedBy: Types.ObjectId;
  githubRepoId: number;
  owner: string;
  name: string;
  fullName: string;
  description: string;
  defaultBranch: string;
  isPrivate: boolean;
  language: string;
  stars: number;
  forks: number;
  openIssuesCount: number;
  openPrsCount: number;
  lastSyncedAt?: Date;
  repoUpdatedAt?: Date;
  webhookId?: number;
  createdAt: Date;
  updatedAt: Date;
}

const gitHubRepositorySchema = new Schema<IGitHubRepository>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    connectedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    githubRepoId: { type: Number, required: true },
    owner: { type: String, required: true },
    name: { type: String, required: true },
    fullName: { type: String, required: true },
    description: { type: String, default: '' },
    defaultBranch: { type: String, default: 'main' },
    isPrivate: { type: Boolean, default: false },
    language: { type: String, default: '' },
    stars: { type: Number, default: 0 },
    forks: { type: Number, default: 0 },
    openIssuesCount: { type: Number, default: 0 },
    openPrsCount: { type: Number, default: 0 },
    lastSyncedAt: { type: Date },
    repoUpdatedAt: { type: Date },
    webhookId: { type: Number },
  },
  { timestamps: true },
);

gitHubRepositorySchema.index({ projectId: 1, fullName: 1 }, { unique: true });

export const GitHubRepositoryModel = mongoose.model<IGitHubRepository>(
  'GitHubRepository',
  gitHubRepositorySchema,
);
