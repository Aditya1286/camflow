import mongoose, { Document, Schema, Types } from 'mongoose';

export type NotificationType =
  | 'task_assigned'
  | 'task_status_changed'
  | 'task_comment'
  | 'project_invitation'
  | 'team_invitation'
  | 'deadline_reminder'
  | 'blocker_alert'
  | 'github_activity'
  | 'mentor_feedback'
  | 'milestone_approved';

export interface INotification extends Document {
  userId: Types.ObjectId;
  projectId?: Types.ObjectId;
  type: NotificationType;
  title: string;
  message: string;
  link?: string;
  isRead: boolean;
  readAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const notificationSchema = new Schema<INotification>(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    type: {
      type: String,
      enum: [
        'task_assigned',
        'task_status_changed',
        'task_comment',
        'project_invitation',
        'team_invitation',
        'deadline_reminder',
        'blocker_alert',
        'github_activity',
        'mentor_feedback',
        'milestone_approved',
      ],
      required: true,
    },
    title: { type: String, required: true, maxlength: 160 },
    message: { type: String, required: true, maxlength: 500 },
    link: { type: String },
    isRead: { type: Boolean, default: false },
    readAt: { type: Date },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, isRead: 1, createdAt: -1 });

export const NotificationModel = mongoose.model<INotification>(
  'Notification',
  notificationSchema,
);
