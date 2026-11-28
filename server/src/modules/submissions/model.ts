import mongoose, { Document, Schema, Types } from 'mongoose';

export interface ISubmissionItem {
  key: string;
  label: string;
  completed: boolean;
  artifactUrl?: string;
  notes?: string;
  updatedBy?: Types.ObjectId;
}

export interface ISubmissionChecklist extends Document {
  projectId: Types.ObjectId;
  items: ISubmissionItem[];
  createdAt: Date;
  updatedAt: Date;
}

export const DEFAULT_SUBMISSION_ITEMS: Array<{ key: string; label: string }> = [
  { key: 'project_report', label: 'Project report' },
  { key: 'abstract', label: 'Abstract' },
  { key: 'problem_statement', label: 'Problem statement' },
  { key: 'system_architecture', label: 'System architecture' },
  { key: 'source_code_repo', label: 'Source code repository' },
  { key: 'testing_docs', label: 'Testing documentation' },
  { key: 'screenshots', label: 'Screenshots' },
  { key: 'deployment_url', label: 'Deployment URL' },
  { key: 'presentation_slides', label: 'Presentation slides' },
  { key: 'final_demo', label: 'Final demonstration' },
];

const submissionChecklistSchema = new Schema<ISubmissionChecklist>(
  {
    projectId: { type: Schema.Types.ObjectId, ref: 'Project', required: true, unique: true },
    items: [
      {
        key: { type: String, required: true },
        label: { type: String, required: true },
        completed: { type: Boolean, default: false },
        artifactUrl: { type: String, default: '' },
        notes: { type: String, default: '' },
        updatedBy: { type: Schema.Types.ObjectId, ref: 'User' },
      },
    ],
  },
  { timestamps: true },
);

export const SubmissionChecklistModel = mongoose.model<ISubmissionChecklist>(
  'SubmissionChecklist',
  submissionChecklistSchema,
);
