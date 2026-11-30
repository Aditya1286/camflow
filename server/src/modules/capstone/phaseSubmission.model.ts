import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IPhaseSubmission extends Document {
  phaseId: Types.ObjectId;
  projectId: Types.ObjectId;
  authorId: Types.ObjectId;
  content: string;          // text note / progress update
  fileUrl?: string;         // uploaded document URL
  fileName?: string;        // original file name
  fileType?: string;        // mime type
  createdAt: Date;
  updatedAt: Date;
}

const phaseSubmissionSchema = new Schema<IPhaseSubmission>(
  {
    phaseId:   { type: Schema.Types.ObjectId, ref: 'CapstonePhase', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    authorId:  { type: Schema.Types.ObjectId, ref: 'User', required: true },
    content:   { type: String, default: '', maxlength: 3000 },
    fileUrl:   { type: String, default: '' },
    fileName:  { type: String, default: '' },
    fileType:  { type: String, default: '' },
  },
  { timestamps: true },
);

export const PhaseSubmissionModel = mongoose.model<IPhaseSubmission>(
  'PhaseSubmission',
  phaseSubmissionSchema,
);
