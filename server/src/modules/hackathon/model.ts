import mongoose, { Document, Schema, Types } from 'mongoose';

export interface IDemoReadinessItem {
  key: string;
  label: string;
  completed: boolean;
  updatedBy?: Types.ObjectId;
}

export interface IHackathon extends Document {
  projectId: Types.ObjectId;
  eventName: string;
  durationHours: 24 | 36 | 48;
  startTime: Date;
  endTime: Date;
  submissionDeadline: Date;
  demoReadinessChecklist: IDemoReadinessItem[];
  finalReportSummary?: string;
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_DEMO_READINESS: Array<{ key: string; label: string }> = [
  { key: 'app_working', label: 'Application working end-to-end' },
  { key: 'core_features', label: 'Core features completed' },
  { key: 'github_repo', label: 'GitHub repository available' },
  { key: 'readme_done', label: 'README completed with setup steps' },
  { key: 'deployed', label: 'Application deployed to public URL' },
  { key: 'testing_done', label: 'Testing completed' },
  { key: 'presentation_ready', label: 'Presentation prepared' },
  { key: 'demo_rehearsed', label: 'Final demonstration rehearsed' },
];

export const DEFAULT_HACKATHON_MILESTONES: string[] = [
  'Idea Finalization',
  'Research and Planning',
  'UI/UX Design',
  'Backend Development',
  'Frontend Development',
  'Integration',
  'Testing',
  'Deployment',
  'Final Presentation',
];

const hackathonSchema = new Schema<IHackathon>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, unique: true },
    eventName: { type: String, required: true, trim: true, maxlength: 150 },
    durationHours: { type: Number, enum: [24, 36, 48], default: 36 },
    startTime: { type: Date, required: true },
    endTime: { type: Date, required: true },
    submissionDeadline: { type: Date, required: true },
    demoReadinessChecklist: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        completed: { type: Boolean, default: false },
        updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
    finalReportSummary: { type: String, maxlength: 4000 },
  },
  { timestamps: true },
);

export const HackathonModel = mongoose.model<IHackathon>('Hackathon', hackathonSchema);
