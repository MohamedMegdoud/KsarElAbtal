import { z } from "zod";

// User Types
export const userRoles = ["president", "director", "teacher", "student"] as const;
export type UserRole = typeof userRoles[number];

export const insertUserSchema = z.object({
  username: z.string().min(3),
  password: z.string().min(6),
  name: z.string().min(2),
  email: z.string().email(),
  role: z.enum(userRoles),
  schoolId: z.string().optional(), // For directors and teachers
});

// Login schema that accepts email or username
export const loginSchema = z.object({
  identifier: z.string().min(3), // Can be email or username
  password: z.string().min(6),
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = InsertUser & {
  id: string;
  createdAt: Date;
};

// School Types
export const insertSchoolSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  address: z.string().min(2),
  phone: z.string().optional(),
  directorId: z.string().optional(), // Made optional for initial creation
  monthlyFee: z.number().positive().default(100),
  quarterlyFee: z.number().positive().default(300),
});

export type InsertSchool = z.infer<typeof insertSchoolSchema>;
export type School = InsertSchool & {
  id: string;
  createdAt: Date;
};

// Student Types
export const gradelevels = ["pre-school", "primary", "middle", "secondary", "university"] as const;
export type GradeLevel = typeof gradelevels[number];

export const studentStatuses = ["active", "inactive"] as const;
export type StudentStatus = typeof studentStatuses[number];

export const insertStudentSchema = z.object({
  firstName: z.string().min(2),
  lastName: z.string().min(2),
  fatherName: z.string().min(2),
  nationalId: z.string().min(10),
  fatherPhone: z.string().min(10),
  gradeLevel: z.enum(gradelevels),
  dateOfBirth: z.string(), // ISO date string
  placeOfBirth: z.string().min(2),
  photoUrl: z.string().optional(),
  groupId: z.string().optional(),
  schoolId: z.string(),
  status: z.enum(studentStatuses).default("active"),
  inactiveDate: z.string().optional(), // ISO date string
});

export type InsertStudent = z.infer<typeof insertStudentSchema>;
export type Student = InsertStudent & {
  id: string;
  studentId: string; // Auto-generated unique ID
  createdAt: Date;
};

// Teacher Types
export const insertTeacherSchema = z.object({
  userId: z.string().min(1, "يجب اختيار المعلم"),
  schoolId: z.string().min(1, "يجب اختيار المدرسة"),
});

export type InsertTeacher = z.infer<typeof insertTeacherSchema>;
export type Teacher = InsertTeacher & {
  id: string;
  createdAt: Date;
};

// Group Types
export const insertGroupSchema = z.object({
  name: z.string().min(2),
  teacherId: z.string(),
  schoolId: z.string(),
  scheduleDays: z.array(z.string()), // Array of days
  scheduleTimes: z.string(), // Time ranges
});

export type InsertGroup = z.infer<typeof insertGroupSchema>;
export type Group = InsertGroup & {
  id: string;
  createdAt: Date;
};

// Quran Surah Types
export const insertQuranSurahSchema = z.object({
  surahNumber: z.number().min(1).max(114),
  name: z.string(),
  totalVerses: z.number().positive(),
});

export type InsertQuranSurah = z.infer<typeof insertQuranSurahSchema>;
export type QuranSurah = InsertQuranSurah & {
  id: string;
};

// Progress Log Types
export const activityTypes = ["memorization", "revision", "tajweed", "other"] as const;
export type ActivityType = typeof activityTypes[number];

export const insertProgressLogSchema = z.object({
  studentId: z.string(),
  teacherId: z.string(),
  surahId: z.string(),
  startVerse: z.number().positive(),
  endVerse: z.number().positive(),
  activityType: z.enum(activityTypes),
  notes: z.string().optional(),
  date: z.string(), // ISO date string
});

export type InsertProgressLog = z.infer<typeof insertProgressLogSchema>;
export type ProgressLog = InsertProgressLog & {
  id: string;
  createdAt: Date;
};

// Attendance Types
export const attendanceStatuses = ["present", "absent", "late", "excused"] as const;
export type AttendanceStatus = typeof attendanceStatuses[number];

export const insertAttendanceSchema = z.object({
  studentId: z.string(),
  groupId: z.string(),
  teacherId: z.string(),
  date: z.string(), // ISO date string
  status: z.enum(attendanceStatuses),
  notes: z.string().optional(),
});

export type InsertAttendance = z.infer<typeof insertAttendanceSchema>;
export type Attendance = InsertAttendance & {
  id: string;
  createdAt: Date;
};

// Payment Types
export const paymentMethods = ["cash", "transfer", "check"] as const;
export type PaymentMethod = typeof paymentMethods[number];

export const paymentStatuses = ["paid", "pending", "overdue", "cancelled"] as const;
export type PaymentStatus = typeof paymentStatuses[number];

export const subscriptionTypes = ["monthly", "quarterly"] as const;
export type SubscriptionType = typeof subscriptionTypes[number];

export const insertPaymentSchema = z.object({
  studentId: z.string(),
  amount: z.number().positive(),
  method: z.enum(paymentMethods),
  date: z.string(), // ISO date string
  status: z.enum(paymentStatuses),
  subscriptionType: z.enum(subscriptionTypes),
  receiptUrl: z.string().optional(),
  notes: z.string().optional(),
});

export type InsertPayment = z.infer<typeof insertPaymentSchema>;
export type Payment = InsertPayment & {
  id: string;
  receiptNumber: string; // Auto-generated
  createdAt: Date;
};

// Student File Types
export const fileTypes = ["document", "photo", "certificate", "other"] as const;
export type FileType = typeof fileTypes[number];

export const insertStudentFileSchema = z.object({
  studentId: z.string(),
  fileName: z.string(),
  fileUrl: z.string(),
  fileType: z.enum(fileTypes),
  uploadedBy: z.string(), // User ID
});

export type InsertStudentFile = z.infer<typeof insertStudentFileSchema>;
export type StudentFile = InsertStudentFile & {
  id: string;
  uploadedAt: Date;
};
