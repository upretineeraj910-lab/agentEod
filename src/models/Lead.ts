import mongoose, { Schema, Document, Model } from "mongoose";

export interface ILead extends Document {
  agentId: mongoose.Types.ObjectId;
  managerId?: mongoose.Types.ObjectId | null;
  date: string; // Format: YYYY-MM-DD (EOD Submission date)
  clientName: string;
  clientPhone: string;
  company: string;
  salary: number;
  requirement: string;
  followUpDate?: string | null; // Format: YYYY-MM-DD
  followUpTime?: string | null; // e.g. "11:30 AM"
  isSentForLogin: boolean;
  bankName?: string | null;
  loginAmount?: number | null;
  isDisbursed: boolean;
  disbursedBank?: string | null;
  disbursedAmount?: number | null;
  disbursedDate?: string | null;
  status: string; // 'In Discussion' | 'Follow Up' | 'Documents Pending' | 'Sent For Login' | 'Approved' | 'Disbursed' | 'Rejected'
  remarks?: string;
  lastActivityDate?: string | null; // Format: YYYY-MM-DD (create or update date)
  lastUpdatedDate?: string | null; // Format: YYYY-MM-DD (set when edited)
  createdAt: Date;
  updatedAt: Date;
}

const LeadSchema = new Schema<ILead>(
  {
    agentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    managerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    date: {
      type: String,
      required: true,
      index: true, // YYYY-MM-DD for fast day/range queries
    },
    clientName: {
      type: String,
      required: [true, "Client name is required"],
      trim: true,
    },
    clientPhone: {
      type: String,
      required: [true, "Client phone number is required"],
      trim: true,
      index: true,
    },
    company: {
      type: String,
      required: [true, "Company name is required"],
      trim: true,
    },
    salary: {
      type: Number,
      required: [true, "Salary is required"],
      min: 0,
    },
    requirement: {
      type: String,
      required: [true, "Requirement is required"],
      trim: true,
    },
    followUpDate: {
      type: String,
      default: null,
      index: true,
    },
    followUpTime: {
      type: String,
      default: null,
      trim: true,
    },
    isSentForLogin: {
      type: Boolean,
      default: false,
      index: true,
    },
    bankName: {
      type: String,
      default: null,
      trim: true,
    },
    loginAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    isDisbursed: {
      type: Boolean,
      default: false,
      index: true,
    },
    disbursedBank: {
      type: String,
      default: null,
      trim: true,
    },
    disbursedAmount: {
      type: Number,
      default: null,
      min: 0,
    },
    disbursedDate: {
      type: String,
      default: null,
      trim: true,
    },
    status: {
      type: String,
      default: "In Discussion",
      trim: true,
    },
    remarks: {
      type: String,
      default: "",
      trim: true,
    },
    lastActivityDate: {
      type: String,
      default: null,
      index: true,
    },
    lastUpdatedDate: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Composite indexes for fast dashboard queries
LeadSchema.index({ agentId: 1, date: -1, createdAt: -1 });
LeadSchema.index({ agentId: 1, lastActivityDate: -1 });
LeadSchema.index({ managerId: 1, date: -1 });
LeadSchema.index({ date: -1, createdAt: -1 });
LeadSchema.index({ lastActivityDate: -1 });
LeadSchema.index({ isDisbursed: 1, disbursedDate: -1 });
LeadSchema.index({ followUpDate: 1 });

const Lead: Model<ILead> =
  mongoose.models.Lead || mongoose.model<ILead>("Lead", LeadSchema);

export default Lead;
