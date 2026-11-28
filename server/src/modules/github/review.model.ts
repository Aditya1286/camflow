import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IGitHubReview extends Document {
  repositoryId: Types.ObjectId;
  projectId: Types.ObjectId;
  prNumber: number;
  githubReviewId: number;
  reviewerUsername: string;
  state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED';
  body: string;
  submittedAt: Date;
  createdAt: Date;
}

const gitHubReviewSchema = new Schema<IGitHubReview>(
  {
    repositoryId: { type: Schema.Types.ObjectId, ref: 'GitHubRepository', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    prNumber: { type: Number, required: true },
    githubReviewId: { type: Number, required: true },
    reviewerUsername: { type: String, required: true },
    state: {
      type: String,
      enum: ['APPROVED', 'CHANGES_REQUESTED', 'COMMENTED', 'DISMISSED'],
      default: 'COMMENTED',
    },
    body: { type: String, default: '' },
    submittedAt: { type: Date, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

gitHubReviewSchema.index({ repositoryId: 1, githubReviewId: 1 }, { unique: true });

export const GitHubReviewModel = mongoose.model<IGitHubReview>(
  'GitHubReview',
  gitHubReviewSchema,
);
