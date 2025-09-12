import mongoose, { Schema } from "mongoose";
import type { ProgressLog as ProgressLogType } from "@shared/schema";

export interface IProgressLog extends Omit<ProgressLogType, "id"> {
  _id: string;
}

const progressLogSchema = new Schema<IProgressLog>({
  studentId: {
    type: String,
    required: true,
    ref: "Student",
  },
  teacherId: {
    type: String,
    required: true,
    ref: "Teacher",
  },
  surahId: {
    type: String,
    required: true,
    ref: "QuranSurah",
  },
  startVerse: {
    type: Number,
    required: true,
    min: 1,
  },
  endVerse: {
    type: Number,
    required: true,
    min: 1,
  },
  activityType: {
    type: String,
    required: true,
    enum: ["memorization", "revision", "tajweed", "other"],
  },
  notes: {
    type: String,
    trim: true,
  },
  date: {
    type: String,
    required: true,
  },
}, {
  timestamps: true,
  toJSON: {
    transform: (doc: any, ret: any) => {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
});

export const ProgressLog = mongoose.model<IProgressLog>("ProgressLog", progressLogSchema);
