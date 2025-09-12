import mongoose, { Schema } from "mongoose";
import type { Teacher as TeacherType } from "@shared/schema";

export interface ITeacher extends Omit<TeacherType, "id"> {
  _id: string;
}

const teacherSchema = new Schema<ITeacher>({
  userId: {
    type: String,
    required: true,
    ref: "User",
  },
  schoolId: {
    type: String,
    required: true,
    ref: "School",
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

export const Teacher = mongoose.model<ITeacher>("Teacher", teacherSchema);
