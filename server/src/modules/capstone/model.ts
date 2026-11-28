import mongoose, { Document, Schema, Types } from 'mongoose';
import type { CapstonePhaseStatus } from '../../types/shared.js';

export interface ICapstoneDocument {
  title: string;
  url: string;
  uploadedBy: Types.ObjectId;
  uploadedAt: Date;
}

export interface ICapstonePhase extends Document {
  projectId: Types.ObjectId;
  phaseNumber: number;
  name: string;
  description: string;
  status: CapstonePhaseStatus;
  dueDate?: Date;
  assignedMembers: Types.ObjectId[];
  documents: ICapstoneDocument[];
  approvedBy?: Types.ObjectId;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_CAPSTONE_PHASES: Array<{ phaseNumber: number; name: string }> = [
  { phaseNumber: 1, name: 'Research' },
  { phaseNumber: 2, name: 'Problem Statement' },
  { phaseNumber: 3, name: 'Planning' },
  { phaseNumber: 4, name: 'System Design' },
  { phaseNumber: 5, name: 'Development' },
  { phaseNumber: 6, name: 'Testing' },
  { phaseNumber: 7, name: 'Documentation' },
  { phaseNumber: 8, name: 'Mentor Review' },
  { phaseNumber: 9, name: 'Presentation' },
  { phaseNumber: 10, name: 'Final Submission' },
];

const capstonePhaseSchema = new Schema<ICapstonePhase>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, index: true },
    phaseNumber: { type: Number, required: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, default: '', maxlength: 1500 },
    status: {
      type: String,
      enum: ['not_started', 'in_progress', 'pending_review', 'changes_requested', 'approved'],
      default: 'not_started',
    },
    dueDate: { type: Date },
    assignedMembers: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    documents: [
      {
        title: { type: String, required: true },
        url: { type: String, required: true },
        uploadedBy: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        uploadedAt: { type: Date, default: Date.now },
      },
    ],
    approvedBy: { type: Schema.Types.ObjectId, ref: 'User' },
    approvedAt: { type: Date },
  },
  { timestamps: true },
);

capstonePhaseSchema.index({ projectId: 1, phaseNumber: 1 }, { unique: true });

export const CapstonePhaseModel = mongoose.model<ICapstonePhase>(
  'CapstonePhase',
  capstonePhaseSchema,
);
