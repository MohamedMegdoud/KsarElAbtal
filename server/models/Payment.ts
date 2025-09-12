import mongoose, { Schema } from "mongoose";
import { nanoid } from "nanoid";
import type { Payment as PaymentType } from "@shared/schema";

export interface IPayment extends Omit<PaymentType, "id"> {
  _id: string;
}

const paymentSchema = new Schema<IPayment>({
  receiptNumber: {
    type: String,
    unique: true,
    default: () => `REC-${nanoid(8).toUpperCase()}`,
  },
  studentId: {
    type: String,
    required: true,
    ref: "Student",
  },
  amount: {
    type: Number,
    required: true,
    min: 0,
  },
  method: {
    type: String,
    required: true,
    enum: ["cash", "transfer", "check"],
  },
  date: {
    type: String,
    required: true,
  },
  status: {
    type: String,
    required: true,
    enum: ["paid", "pending", "overdue", "cancelled"],
  },
  subscriptionType: {
    type: String,
    required: true,
    enum: ["monthly", "quarterly"],
  },
  receiptUrl: {
    type: String,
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

export const Payment = mongoose.model<IPayment>("Payment", paymentSchema);
