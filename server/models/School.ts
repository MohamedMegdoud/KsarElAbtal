import mongoose, { Schema } from "mongoose";
import type { School as SchoolType } from "@shared/schema";

export interface ISchool extends Omit<SchoolType, "id"> {
  _id: string;
}

const schoolSchema = new Schema<ISchool>({
  name: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  location: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  directorId: {
    type: String,
    required: true,
    ref: "User",
  },
  monthlyFee: {
    type: Number,
    required: true,
    min: 0,
  },
  quarterlyFee: {
    type: Number,
    required: true,
    min: 0,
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

export const School = mongoose.model<ISchool>("School", schoolSchema);
