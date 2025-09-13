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
  description: {
    type: String,
    required: false,
    trim: true,
  },
  address: {
    type: String,
    required: true,
    trim: true,
    minlength: 2,
  },
  phone: {
    type: String,
    required: false,
    trim: true,
  },
  directorId: {
    type: String,
    required: false, // Made optional for initial creation
    ref: "User",
  },
  monthlyFee: {
    type: Number,
    required: true,
    min: 0,
    default: 100,
  },
  quarterlyFee: {
    type: Number,
    required: true,
    min: 0,
    default: 300,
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
