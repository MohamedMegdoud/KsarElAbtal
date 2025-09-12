import mongoose, { Schema } from "mongoose";
import type { QuranSurah as QuranSurahType } from "@shared/schema";

export interface IQuranSurah extends Omit<QuranSurahType, "id"> {
  _id: string;
}

const quranSurahSchema = new Schema<IQuranSurah>({
  surahNumber: {
    type: Number,
    required: true,
    unique: true,
    min: 1,
    max: 114,
  },
  name: {
    type: String,
    required: true,
    trim: true,
  },
  totalVerses: {
    type: Number,
    required: true,
    min: 1,
  },
}, {
  toJSON: {
    transform: (doc: any, ret: any) => {
      ret.id = ret._id?.toString();
      delete ret._id;
      delete ret.__v;
      return ret;
    },
  },
});

export const QuranSurah = mongoose.model<IQuranSurah>("QuranSurah", quranSurahSchema);
