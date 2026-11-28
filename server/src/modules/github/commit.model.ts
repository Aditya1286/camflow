import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGitHubCommit extends Document {
  repositoryId: Types.ObjectId;
  projectId: Types.ObjectId;
  sha: string;
  message: string;
  authorName: string;
  authorEmail: string;
  authorUsername: string;
  committerName: string;
  branch: string;
  committedAt: Date;
  url: string;
  additions: number;
  deletions: number;
  filesChanged: number;
  linkedTaskId?: Types.ObjectId;
  createdAt: Date;
}

const gitHubCommitSchema = new Schema<IGitHubCommit>(
  {
    repositoryId: { type: Schema.Types.ObjectId, ref: 'GitHubRepository', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    sha: { type: String, required: true },
    message: { type: String, required: true },
    authorName: { type: String, default: '' },
    authorEmail: { type: String, default: '' },
    authorUsername: { type: String, default: '' },
    committerName: { type: String, default: '' },
    branch: { type: String, default: 'main' },
    committedAt: { type: Date, required: true },
    url: { type: String, default: '' },
    additions: { type: Number, default: 0 },
    deletions: { type: Number, default: 0 },
    filesChanged: { type: Number, default: 0 },
    linkedTaskId: { type: Schema.Types.ObjectId, ref: 'Task' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

gitHubCommitSchema.index({ repositoryId: 1, sha: 1 }, { unique: true });
gitHubCommitSchema.index({ projectId: 1, committedAt: -1 });

export const GitHubCommitModel = mongoose.model<IGitHubCommit>(
  'GitHubCommit',
  gitHubCommitSchema,
);
