import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ITeamMember {
  userId: Types.ObjectId;
  role: string;
  joinedAt: Date;
}

export interface ITeam extends Document {
  name: string;
  description: string;
  leaderId: Types.ObjectId;
  projectInterests: string[];
  preferredTechStack: string[];
  requiredRoles: string[];
  maxSize: number;
  visibility: 'public' | 'private';
  members: ITeamMember[];
  createdAt: Date;
  updatedAt: Date;
}

const teamSchema = new Schema<ITeam>(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
    description: { type: String, default: '', maxlength: 1000 },
    leaderId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    projectInterests: { type: [String], default: [] },
    preferredTechStack: { type: [String], default: [] },
    requiredRoles: { type: [String], default: [] },
    maxSize: { type: Number, default: 5, min: 2, max: 12 },
    visibility: { type: String, enum: ['public', 'private'], default: 'public' },
    members: [
      {
        userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        role: { type: String, default: 'Developer' },
        joinedAt: { type: Date, default: Date.now },
      },
    ],
  },
  { timestamps: true },
);

teamSchema.index({ preferredTechStack: 1 });
teamSchema.index({ requiredRoles: 1 });

export const TeamModel = mongoose.model<ITeam>('Team', teamSchema);
