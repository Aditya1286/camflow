import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IAttachment extends Document {
  projectId: Types.ObjectId;
  taskId?: Types.ObjectId;
  uploadedBy: Types.ObjectId;
  filename: string;
  url: string;
  mimeType: string;
  sizeBytes: number;
  cloudinaryPublicId: string;
  createdAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', index: true },
    uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    filename: { type: String, required: true },
    url: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true },
    cloudinaryPublicId: { type: String, required: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const AttachmentModel = mongoose.model<IAttachment>('Attachment', attachmentSchema);
