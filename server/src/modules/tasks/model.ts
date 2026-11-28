import mongoose, { Document, Schema, Types } from 'mongoose';
import type { TaskPriority, TaskStatus } from '../../types/shared.js';

export interface ITask extends Document {
  projectId: Types.ObjectId;
  taskKey: string;
  title: string;
  description: string;
  assignees: Types.ObjectId[];
  reporterId: Types.ObjectId;
  priority: TaskPriority;
  status: TaskStatus;
  startDate?: Date;
  dueDate?: Date;
  estimatedHours: number;
  actualHours: number;
  labels: string[];
  milestoneId?: Types.ObjectId;
  blockerReason?: string;
  githubIssueNumber?: number;
  githubBranch?: string;
  githubPrNumber?: number;
  order: number;
  completedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const taskSchema = new Schema<ITask>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true },
    taskKey: { type: String, required: true, uppercase: true, trim: true },
    title: { type: String, required: true, trim: true, minlength: 2, maxlength: 200 },
    description: { type: String, default: '', maxlength: 5000 },
    assignees: [{ type: Schema.Types.ObjectId, ref: 'User' }],
    reporterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
    },
    status: {
      type: String,
      enum: ['backlog', 'todo', 'in_progress', 'in_review', 'blocked', 'done'],
      default: 'todo',
    },
    startDate: { type: Date },
    dueDate: { type: Date },
    estimatedHours: { type: Number, default: 2, min: 0 },
    actualHours: { type: Number, default: 0, min: 0 },
    labels: { type: [String], default: [] },
    milestoneId: { type: Schema.Types.ObjectId, ref: 'Milestone' },
    blockerReason: { type: String, maxlength: 500 },
    githubIssueNumber: { type: Number },
    githubBranch: { type: String },
    githubPrNumber: { type: Number },
    order: { type: Number, default: 0 },
    completedAt: { type: Date },
  },
  { timestamps: true },
);

taskSchema.index({ projectId: 1, taskKey: 1 }, { unique: true });
taskSchema.index({ projectId: 1, status: 1, order: 1 });
taskSchema.index({ assignees: 1, status: 1 });
taskSchema.index({ dueDate: 1 });

export const TaskModel = mongoose.model<ITask>('Task', taskSchema);
