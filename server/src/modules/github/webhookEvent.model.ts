import mongoose, { Document, Schema } from 'mongoose';

export interface IGitHubWebhookEvent extends Document {
  deliveryId: string;
  eventType: string;
  repositoryFullName: string;
  payloadHash: string;
  status: 'received' | 'processed' | 'failed';
  errorMessage?: string;
  processedAt?: Date;
  createdAt: Date;
}

const gitHubWebhookEventSchema = new Schema<IGitHubWebhookEvent>(
  {
    deliveryId: { type: String, required: true, unique: true },
    eventType: { type: String, required: true },
    repositoryFullName: { type: String, default: '' },
    payloadHash: { type: String, required: true },
    status: { type: String, enum: ['received', 'processed', 'failed'], default: 'received' },
    errorMessage: { type: String },
    processedAt: { type: Date },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const GitHubWebhookEventModel = mongoose.model<IGitHubWebhookEvent>(
  'GitHubWebhookEvent',
  gitHubWebhookEventSchema,
);
