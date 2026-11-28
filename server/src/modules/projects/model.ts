import mongoose, { Document, Schema, Types } from 'mongoose';
import type {
  ProjectMode,
  ProjectStatus,
  ProjectType,
  ProjectVisibility,
} from '../../types/shared.js';

export interface IProject extends Document {
  name: string;
  key: string;
  description: string;
  type: ProjectType;
  category: string;
  mode: ProjectMode;
  techStack: string[];
  ownerId: Types.ObjectId;
  startDate: Date;
  deadline: Date;
  visibility: ProjectVisibility;
  status: ProjectStatus;
  bannerUrl?: string;
  objectives: string[];
  taskSequence: number;
  autoTransitionOnPrMerge: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const projectSchema = new Schema<IProject>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 120 },
    key: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
      minlength: 2,
      maxlength: 8,
    },
    description: { type: String, default: '', maxlength: 2000 },
    type: { type: String, enum: ['hackathon', 'capstone'], required: true },
    category: { type: String, default: 'General', maxlength: 80 },
    mode: { type: String, enum: ['remote', 'hybrid', 'onsite'], default: 'hybrid' },
    techStack: { type: [String], default: [] },
    ownerId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    startDate: { type: Date, required: true },
    deadline: { type: Date, required: true },
    visibility: { type: String, enum: ['public', 'private', 'team'], default: 'team' },
    status: {
      type: String,
      enum: ['planning', 'active', 'completed', 'archived'],
      default: 'active',
    },
    bannerUrl: { type: String, default: '' },
    objectives: { type: [String], default: [] },
    taskSequence: { type: Number, default: 0 },
    autoTransitionOnPrMerge: { type: Boolean, default: true },
  },
  { timestamps: true },
);

projectSchema.index({ type: 1, status: 1 });
projectSchema.index({ deadline: 1 });

export const ProjectModel = mongoose.model<IProject>('Project', projectSchema);
