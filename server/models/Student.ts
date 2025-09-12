import mongoose, { Schema } from "mongoose";
import { nanoid } from "nanoid";
import type { Student as StudentType } from "@shared/schema";

export interface IStudent extends Omit<StudentType, "id"> {
  _id: string;
}

const studentSchema = new Schema<IStudent>({
  studentId: {
    type: String,
    unique: true,
    default: () => `STU-${nanoid(8).toUpperCase()}`,
  },
  firstName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  lastName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  fatherName: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  nationalId: {
    type: String,
    required: true,
    unique: true,
    minlength: 10,
  },
  fatherPhone: {
    type: String,
    required: true,
    minlength: 10,
  },
  gradeLevel: {
    type: String,
    required: true,
    enum: ["pre-school", "primary", "middle", "secondary", "university"],
  },
  dateOfBirth: {
    type: String,
    required: true,
  },
  placeOfBirth: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  photoUrl: {
    type: String,
  },
  groupId: {
    type: String,
    ref: "Group",
  },
  schoolId: {
    type: String,
    required: true,
    ref: "School",
  },
  status: {
    type: String,
    required: true,
    enum: ["active", "inactive"],
    default: "active",
  },
  inactiveDate: {
    type: String,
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

export const Student = mongoose.model<IStudent>("Student", studentSchema);
