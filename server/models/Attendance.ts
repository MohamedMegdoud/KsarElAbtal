import mongoose, { Schema } from "mongoose";
import type { Attendance as AttendanceType } from "@shared/schema";

export interface IAttendance extends Omit<AttendanceType, "id"> {
  _id: string;
}

const attendanceSchema = new Schema<IAttendance>({
  studentId: {
    type: String,
    required: true,
    ref: "Student",
  },
  groupId: {
    type: String,
    required: true,
    ref: "Group",
  },
  teacherId: {
    type: String,
    required: true,
    ref: "Teacher",
  },
  date: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    required: true,
    enum: ["present", "absent", "late", "excused"],
  },
  notes: {
    type: String,
    trim: true,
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

// Compound index to prevent duplicate attendance records for same student on same date
attendanceSchema.index({ studentId: 1, date: 1 }, { unique: true });

export const Attendance = mongoose.model<IAttendance>("Attendance", attendanceSchema);
