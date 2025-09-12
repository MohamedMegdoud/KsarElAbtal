import mongoose, { Schema } from "mongoose";
import type { StudentFile as StudentFileType } from "@shared/schema";

export interface IStudentFile extends Omit<StudentFileType, "id"> {
  _id: string;
}

const studentFileSchema = new Schema<IStudentFile>({
  studentId: {
    type: String,
    required: true,
    ref: "Student",
  },
  fileName: {
    type: String,
    required: true,
    trim: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  fileType: {
    type: String,
    required: true,
    enum: ["document", "photo", "certificate", "other"],
  },
  uploadedBy: {
    type: String,
    required: true,
    ref: "User",
  },
}, {
  timestamps: { createdAt: "uploadedAt", updatedAt: false },
  toJSON: {
    transform: (doc: any, ret: any) => {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
});

export const StudentFile = mongoose.model<IStudentFile>("StudentFile", studentFileSchema);
