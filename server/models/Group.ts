import mongoose, { Schema } from "mongoose";
import type { Group as GroupType } from "@shared/schema";

export interface IGroup extends Omit<GroupType, "id"> {
  _id: string;
}

const groupSchema = new Schema<IGroup>({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  teacherId: {
    type: String,
    required: true,
    ref: "Teacher",
  },
  schoolId: {
    type: String,
    required: true,
    ref: "School",
  },
  scheduleDays: [{
    type: String,
    required: true,
  }],
  scheduleTimes: {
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

export const Group = mongoose.model<IGroup>("Group", groupSchema);
