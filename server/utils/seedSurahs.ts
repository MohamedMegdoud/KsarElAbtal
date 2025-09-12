import mongoose from "mongoose";
import { QuranSurah } from "../models/QuranSurah";

const quranSurahs = [
  { surahNumber: 1, name: "الفاتحة", totalVerses: 7 },
  { surahNumber: 2, name: "البقرة", totalVerses: 286 },
  { surahNumber: 3, name: "آل عمران", totalVerses: 200 },
  { surahNumber: 4, name: "النساء", totalVerses: 176 },
  { surahNumber: 5, name: "المائدة", totalVerses: 120 },
  { surahNumber: 6, name: "الأنعام", totalVerses: 165 },
  { surahNumber: 7, name: "الأعراف", totalVerses: 206 },
  { surahNumber: 8, name: "الأنفال", totalVerses: 75 },
  { surahNumber: 9, name: "التوبة", totalVerses: 129 },
  { surahNumber: 10, name: "يونس", totalVerses: 109 },
  { surahNumber: 11, name: "هود", totalVerses: 123 },
  { surahNumber: 12, name: "يوسف", totalVerses: 111 },
  { surahNumber: 13, name: "الرعد", totalVerses: 43 },
  { surahNumber: 14, name: "إبراهيم", totalVerses: 52 },
  { surahNumber: 15, name: "الحجر", totalVerses: 99 },
  { surahNumber: 16, name: "النحل", totalVerses: 128 },
  { surahNumber: 17, name: "الإسراء", totalVerses: 111 },
  { surahNumber: 18, name: "الكهف", totalVerses: 110 },
  { surahNumber: 19, name: "مريم", totalVerses: 98 },
  { surahNumber: 20, name: "طه", totalVerses: 135 },
  { surahNumber: 21, name: "الأنبياء", totalVerses: 112 },
  { surahNumber: 22, name: "الحج", totalVerses: 78 },
  { surahNumber: 23, name: "المؤمنون", totalVerses: 118 },
  { surahNumber: 24, name: "النور", totalVerses: 64 },
  { surahNumber: 25, name: "الفرقان", totalVerses: 77 },
  { surahNumber: 26, name: "الشعراء", totalVerses: 227 },
  { surahNumber: 27, name: "النمل", totalVerses: 93 },
  { surahNumber: 28, name: "القصص", totalVerses: 88 },
  { surahNumber: 29, name: "العنكبوت", totalVerses: 69 },
  { surahNumber: 30, name: "الروم", totalVerses: 60 },
  { surahNumber: 31, name: "لقمان", totalVerses: 34 },
  { surahNumber: 32, name: "السجدة", totalVerses: 30 },
  { surahNumber: 33, name: "الأحزاب", totalVerses: 73 },
  { surahNumber: 34, name: "سبأ", totalVerses: 54 },
  { surahNumber: 35, name: "فاطر", totalVerses: 45 },
  { surahNumber: 36, name: "يس", totalVerses: 83 },
  { surahNumber: 37, name: "الصافات", totalVerses: 182 },
  { surahNumber: 38, name: "ص", totalVerses: 88 },
  { surahNumber: 39, name: "الزمر", totalVerses: 75 },
  { surahNumber: 40, name: "غافر", totalVerses: 85 },
  { surahNumber: 41, name: "فصلت", totalVerses: 54 },
  { surahNumber: 42, name: "الشورى", totalVerses: 53 },
  { surahNumber: 43, name: "الزخرف", totalVerses: 89 },
  { surahNumber: 44, name: "الدخان", totalVerses: 59 },
  { surahNumber: 45, name: "الجاثية", totalVerses: 37 },
  { surahNumber: 46, name: "الأحقاف", totalVerses: 35 },
  { surahNumber: 47, name: "محمد", totalVerses: 38 },
  { surahNumber: 48, name: "الفتح", totalVerses: 29 },
  { surahNumber: 49, name: "الحجرات", totalVerses: 18 },
  { surahNumber: 50, name: "ق", totalVerses: 45 },
  { surahNumber: 51, name: "الذاريات", totalVerses: 60 },
  { surahNumber: 52, name: "الطور", totalVerses: 49 },
  { surahNumber: 53, name: "النجم", totalVerses: 62 },
  { surahNumber: 54, name: "القمر", totalVerses: 55 },
  { surahNumber: 55, name: "الرحمن", totalVerses: 78 },
  { surahNumber: 56, name: "الواقعة", totalVerses: 96 },
  { surahNumber: 57, name: "الحديد", totalVerses: 29 },
  { surahNumber: 58, name: "المجادلة", totalVerses: 22 },
  { surahNumber: 59, name: "الحشر", totalVerses: 24 },
  { surahNumber: 60, name: "الممتحنة", totalVerses: 13 },
  { surahNumber: 61, name: "الصف", totalVerses: 14 },
  { surahNumber: 62, name: "الجمعة", totalVerses: 11 },
  { surahNumber: 63, name: "المنافقون", totalVerses: 11 },
  { surahNumber: 64, name: "التغابن", totalVerses: 18 },
  { surahNumber: 65, name: "الطلاق", totalVerses: 12 },
  { surahNumber: 66, name: "التحريم", totalVerses: 12 },
  { surahNumber: 67, name: "الملك", totalVerses: 30 },
  { surahNumber: 68, name: "القلم", totalVerses: 52 },
  { surahNumber: 69, name: "الحاقة", totalVerses: 52 },
  { surahNumber: 70, name: "المعارج", totalVerses: 44 },
  { surahNumber: 71, name: "نوح", totalVerses: 28 },
  { surahNumber: 72, name: "الجن", totalVerses: 28 },
  { surahNumber: 73, name: "المزمل", totalVerses: 20 },
  { surahNumber: 74, name: "المدثر", totalVerses: 56 },
  { surahNumber: 75, name: "القيامة", totalVerses: 40 },
  { surahNumber: 76, name: "الإنسان", totalVerses: 31 },
  { surahNumber: 77, name: "المرسلات", totalVerses: 50 },
  { surahNumber: 78, name: "النبأ", totalVerses: 40 },
  { surahNumber: 79, name: "النازعات", totalVerses: 46 },
  { surahNumber: 80, name: "عبس", totalVerses: 42 },
  { surahNumber: 81, name: "التكوير", totalVerses: 29 },
  { surahNumber: 82, name: "الانفطار", totalVerses: 19 },
  { surahNumber: 83, name: "المطففين", totalVerses: 36 },
  { surahNumber: 84, name: "الانشقاق", totalVerses: 25 },
  { surahNumber: 85, name: "البروج", totalVerses: 22 },
  { surahNumber: 86, name: "الطارق", totalVerses: 17 },
  { surahNumber: 87, name: "الأعلى", totalVerses: 19 },
  { surahNumber: 88, name: "الغاشية", totalVerses: 26 },
  { surahNumber: 89, name: "الفجر", totalVerses: 30 },
  { surahNumber: 90, name: "البلد", totalVerses: 20 },
  { surahNumber: 91, name: "الشمس", totalVerses: 15 },
  { surahNumber: 92, name: "الليل", totalVerses: 21 },
  { surahNumber: 93, name: "الضحى", totalVerses: 11 },
  { surahNumber: 94, name: "الشرح", totalVerses: 8 },
  { surahNumber: 95, name: "التين", totalVerses: 8 },
  { surahNumber: 96, name: "العلق", totalVerses: 19 },
  { surahNumber: 97, name: "القدر", totalVerses: 5 },
  { surahNumber: 98, name: "البينة", totalVerses: 8 },
  { surahNumber: 99, name: "الزلزلة", totalVerses: 8 },
  { surahNumber: 100, name: "العاديات", totalVerses: 11 },
  { surahNumber: 101, name: "القارعة", totalVerses: 11 },
  { surahNumber: 102, name: "التكاثر", totalVerses: 8 },
  { surahNumber: 103, name: "العصر", totalVerses: 3 },
  { surahNumber: 104, name: "الهمزة", totalVerses: 9 },
  { surahNumber: 105, name: "الفيل", totalVerses: 5 },
  { surahNumber: 106, name: "قريش", totalVerses: 4 },
  { surahNumber: 107, name: "الماعون", totalVerses: 7 },
  { surahNumber: 108, name: "الكوثر", totalVerses: 3 },
  { surahNumber: 109, name: "الكافرون", totalVerses: 6 },
  { surahNumber: 110, name: "النصر", totalVerses: 3 },
  { surahNumber: 111, name: "المسد", totalVerses: 5 },
  { surahNumber: 112, name: "الإخلاص", totalVerses: 4 },
  { surahNumber: 113, name: "الفلق", totalVerses: 5 },
  { surahNumber: 114, name: "الناس", totalVerses: 6 }
];

export const seedSurahs = async (): Promise<void> => {
  try {
    // Check if mongoose is connected
    if (mongoose.connection.readyState !== 1) {
      console.log("Database not connected, skipping Surah seeding...");
      return;
    }

    // Check if surahs are already seeded
    const existingSurahs = await QuranSurah.countDocuments();
    if (existingSurahs > 0) {
      console.log("Surahs already seeded, skipping...");
      return;
    }

    console.log("Seeding Quran Surahs...");
    
    // Insert all surahs
    await QuranSurah.insertMany(quranSurahs);
    
    console.log(`Successfully seeded ${quranSurahs.length} Quran Surahs`);
  } catch (error) {
    console.error("Error seeding Quran Surahs:", error);
    // Don't throw the error - allow app to continue without seeding
    console.log("Continuing without Surah data...");
  }
};
