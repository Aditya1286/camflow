import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISubtask extends Document {
  taskId: Types.ObjectId;
  title: string;
  isCompleted: boolean;
  assigneeId?: Types.ObjectId;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const subtaskSchema = new Schema<ISubtask>(
  {
    taskId: { type: Schema.Types.ObjectId, ref: 'Task', required: true, index: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    isCompleted: { type: Boolean, default: false },
    assigneeId: { type: Schema.Types.ObjectId, ref: 'User' },
    order: { type: Number, default: 0 },
  },
  { timestamps: true },
);

export const SubtaskModel = mongoose.model<ISubtask>('Subtask', subtaskSchema);
