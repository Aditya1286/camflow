import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ITaskDependency extends Document {
  taskId: Types.ObjectId;
  dependsOnTaskId: Types.ObjectId;
  type: 'blocks' | 'blocked_by';
  createdAt: Date;
}

const taskDependencySchema = new Schema<ITaskDependency>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    dependsOnTaskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true },
    type: { type: String, enum: ['blocks', 'blocked_by'], default: 'blocked_by' },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

taskDependencySchema.index({ taskId: 1, dependsOnTaskId: 1 }, { unique: true });

export const TaskDependencyModel = mongoose.model<ITaskDependency>(
  'TaskDependency',
  taskDependencySchema,
);
