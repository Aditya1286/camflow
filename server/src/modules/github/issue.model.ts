import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGitHubIssue extends Document {
  repositoryId: Types.ObjectId;
  projectId: Types.ObjectId;
  issueNumber: number;
  title: string;
  creatorUsername: string;
  assignees: string[];
  labels: string[];
  state: 'open' | 'closed';
  url: string;
  linkedTaskId?: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

const gitHubIssueSchema = new Schema<IGitHubIssue>(
  {
    repositoryId: { type: Schema.Types.ObjectId, ref: 'GitHubRepository', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    issueNumber: { type: Number, required: true },
    title: { type: String, required: true },
    creatorUsername: { type: String, required: true },
    assignees: { type: [String], default: [] },
    labels: { type: [String], default: [] },
    state: { type: String, enum: ['open', 'closed'], default: 'open' },
    url: { type: String, default: '' },
    linkedTaskId: { type: Schema.Types.ObjectId, ref: 'Task' },
  },
  { timestamps: true },
);

gitHubIssueSchema.index({ repositoryId: 1, issueNumber: 1 }, { unique: true });

export const GitHubIssueModel = mongoose.model<IGitHubIssue>(
  'GitHubIssue',
  gitHubIssueSchema,
);
