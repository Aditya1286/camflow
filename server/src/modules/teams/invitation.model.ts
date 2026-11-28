import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ITeamInvitation extends Document {
  teamId: Types.ObjectId;
  projectId?: Types.ObjectId;
  inviterId: Types.ObjectId;
  inviteeId: Types.ObjectId;
  role: string;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
  message?: string;
  createdAt: Date;
  updatedAt: Date;
}

const teamInvitationSchema = new Schema<ITeamInvitation>(
  {
    teamId: { type: Schema.Types.ObjectId, ref: 'Team', required: true, index: true },
    projectId: { type: Schema.Types.ObjectId, ref: 'Project' },
    inviterId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    inviteeId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    role: { type: String, default: 'Member' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'rejected', 'expired'],
      default: 'pending',
    },
    message: { type: String, maxlength: 400 },
  },
  { timestamps: true },
);

teamInvitationSchema.index({ teamId: 1, inviteeId: 1, status: 1 });

export const TeamInvitationModel = mongoose.model<ITeamInvitation>(
  'TeamInvitation',
  teamInvitationSchema,
);
