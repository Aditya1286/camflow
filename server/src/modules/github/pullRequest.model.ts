import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGitHubPullRequest extends Document {
  repositoryId: Types.ObjectId;
  projectId: Types.ObjectId;
  prNumber: number;
  title: string;
  description: string;
  authorUsername: string;
  reviewers: string[];
  state: 'open' | 'closed' | 'merged';
  headBranch: string;
  baseBranch: string;
  createdAtGh: Date;
  mergedAtGh?: Date;
  changedFiles: number;
  additions: number;
  deletions: number;
  url: string;
  linkedTaskId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const gitHubPullRequestSchema = new Schema<IGitHubPullRequest>(
  {
    repositoryId: { type: Schema.Types.ObjectId, ref: 'GitHubRepository', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    prNumber: { type: Number, required: true },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    authorUsername: { type: String, required: true },
    reviewers: { type: [String], default: [] },
    state: { type: String, enum: ['open', 'closed', 'merged'], default: 'open' },
    headBranch: { type: String, default: '' },
    baseBranch: { type: String, default: 'main' },
    createdAtGh: { type: Date, required: true },
    mergedAtGh: { type: Date },
    changedFiles: { type: Number, default: 0 },
    additions: { type: Number, default: 0 },
    deletions: { type: Number, default: 0 },
    url: { type: String, default: '' },
    linkedTaskId: { type: Schema.Types.ObjectId, ref: 'Task' },
  },
  { timestamps: true },
);

gitHubPullRequestSchema.index({ repositoryId: 1, prNumber: 1 }, { unique: true });

export const GitHubPullRequestModel = mongoose.model<IGitHubPullRequest>(
  'GitHubPullRequest',
  gitHubPullRequestSchema,
);
