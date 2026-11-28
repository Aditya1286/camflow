import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IMentorFeedback extends Document {
  projectId: Types.ObjectId;
  phaseId?: Types.ObjectId;
  mentorId: Types.ObjectId;
  feedback: string;
  actionRequired: 'none' | 'modifications_requested' | 'approved';
  resolved: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const mentorFeedbackSchema = new Schema<IMentorFeedback>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    phaseId: { type: Schema.Types.ObjectId, ref: 'CapstonePhase' },
    mentorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    feedback: { type: String, required: true, maxlength: 2000 },
    actionRequired: {
      type: String,
      enum: ['none', 'modifications_requested', 'approved'],
      default: 'none',
    },
    resolved: { type: Boolean, default: false },
  },
  { timestamps: true },
);

export const MentorFeedbackModel = mongoose.model<IMentorFeedback>(
  'MentorFeedback',
  mentorFeedbackSchema,
);
