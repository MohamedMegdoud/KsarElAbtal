import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { ProgressLog } from "../models/ProgressLog";
import { QuranSurah } from "../models/QuranSurah";
import { Student } from "../models/Student";
import { Teacher } from "../models/Teacher";
import { Group } from "../models/Group";
import { insertProgressLogSchema } from "@shared/schema";

export const getProgress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;
    const { studentId, surahId, activityType, page = 1, limit = 20 } = req.query;

    let studentQuery: any = {};

    // Build student query based on role
    if (role === "president") {
      // Presidents can see all progress
    } else if (role === "director") {
      studentQuery.schoolId = userSchoolId;
    } else if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(404).json({ message: "Teacher record not found" });
        return;
      }
      const teacherGroups = await Group.find({ teacherId: teacher._id }).distinct("_id");
      const groupStudents = await Student.find({ groupId: { $in: teacherGroups } }).distinct("_id");
      studentQuery._id = { $in: groupStudents };
    } else if (role === "student") {
      // Students can only see their own progress
      studentQuery._id = userId; // Assuming student user ID matches student record
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    // Get accessible students
    const students = await Student.find(studentQuery).distinct("_id");
    let query: any = { studentId: { $in: students } };

    // Apply filters
    if (studentId) query.studentId = studentId;
    if (surahId) query.surahId = surahId;
    if (activityType) query.activityType = activityType;

    const skip = (Number(page) - 1) * Number(limit);
    const progressLogs = await ProgressLog.find(query)
      .populate("studentId", "firstName lastName studentId")
      .populate("teacherId", "userId")
      .populate("surahId", "name surahNumber")
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await ProgressLog.countDocuments(query);

    res.json({
      progressLogs,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error("Get progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getStudentProgress = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { studentId } = req.params;
    const { role, schoolId: userSchoolId, id: userId } = req.user!;

    // Validate student and check access
    const student = await Student.findById(studentId).populate("schoolId", "name");
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }

    // Check access permissions
    if (role !== "president") {
      if (role === "director" && student.schoolId.toString() !== userSchoolId) {
        res.status(403).json({ message: "Access denied" });
        return;
      }
      if (role === "teacher") {
        const teacher = await Teacher.findOne({ userId });
        if (!teacher) {
          res.status(404).json({ message: "Teacher record not found" });
          return;
        }
        const teacherGroups = await Group.find({ teacherId: teacher._id }).distinct("_id");
        const isStudentInTeacherGroups = teacherGroups.some(groupId => 
          student.groupId && groupId.toString() === student.groupId.toString()
        );
        if (!isStudentInTeacherGroups) {
          res.status(403).json({ message: "Access denied" });
          return;
        }
      }
      if (role === "student" && studentId !== userId) {
        res.status(403).json({ message: "Access denied" });
        return;
      }
    }

    // Get all progress logs for the student
    const progressLogs = await ProgressLog.find({ studentId })
      .populate("teacherId", "userId")
      .populate("surahId", "name surahNumber totalVerses")
      .sort({ date: -1 });

    // Calculate progress statistics
    const stats = await calculateStudentStats(studentId);

    res.json({
      student: student.toJSON(),
      progressLogs,
      stats,
    });
  } catch (error) {
    console.error("Get student progress error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createProgressLog = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, id: userId } = req.user!;

    // Only teachers can create progress logs
    if (role !== "teacher") {
      res.status(403).json({ message: "Only teachers can create progress logs" });
      return;
    }

    const teacher = await Teacher.findOne({ userId });
    if (!teacher) {
      res.status(404).json({ message: "Teacher record not found" });
      return;
    }

    const validatedData = insertProgressLogSchema.parse({
      ...req.body,
      teacherId: teacher._id.toString(),
    });

    // Validate student access
    const student = await Student.findById(validatedData.studentId);
    if (!student) {
      res.status(400).json({ message: "Invalid student ID" });
      return;
    }

    // Check if student is in teacher's groups
    const teacherGroups = await Group.find({ teacherId: teacher._id }).distinct("_id");
    const isStudentInTeacherGroups = teacherGroups.some(groupId => 
      student.groupId && groupId.toString() === student.groupId.toString()
    );
    
    if (!isStudentInTeacherGroups) {
      res.status(403).json({ message: "Access denied to this student" });
      return;
    }

    // Validate Surah exists
    const surah = await QuranSurah.findById(validatedData.surahId);
    if (!surah) {
      res.status(400).json({ message: "Invalid Surah ID" });
      return;
    }

    // Validate verse ranges
    if (validatedData.startVerse > validatedData.endVerse) {
      res.status(400).json({ message: "Start verse cannot be greater than end verse" });
      return;
    }

    if (validatedData.endVerse > surah.totalVerses) {
      res.status(400).json({ message: `End verse cannot exceed total verses in ${surah.name} (${surah.totalVerses})` });
      return;
    }

    const progressLog = new ProgressLog(validatedData);
    await progressLog.save();

    const populatedLog = await ProgressLog.findById(progressLog._id)
      .populate("studentId", "firstName lastName studentId")
      .populate("teacherId", "userId")
      .populate("surahId", "name surahNumber");

    res.status(201).json(populatedLog);
  } catch (error) {
    console.error("Create progress log error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const updateProgressLog = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, id: userId } = req.user!;

    const progressLog = await ProgressLog.findById(id).populate("teacherId", "userId");
    if (!progressLog) {
      res.status(404).json({ message: "Progress log not found" });
      return;
    }

    // Only the teacher who created the log can update it
    const teacher = await Teacher.findOne({ userId });
    if (!teacher || progressLog.teacherId.toString() !== teacher._id.toString()) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const updateData = { ...req.body };
    delete updateData.teacherId; // Don't allow changing teacher
    delete updateData.studentId; // Don't allow changing student

    const partialSchema = insertProgressLogSchema.partial().omit({ teacherId: true, studentId: true });
    const validatedData = partialSchema.parse(updateData);

    // If updating Surah, validate it and verse ranges
    if (validatedData.surahId) {
      const surah = await QuranSurah.findById(validatedData.surahId);
      if (!surah) {
        res.status(400).json({ message: "Invalid Surah ID" });
        return;
      }

      const endVerse = validatedData.endVerse || progressLog.endVerse;
      if (endVerse > surah.totalVerses) {
        res.status(400).json({ message: `End verse cannot exceed total verses in ${surah.name} (${surah.totalVerses})` });
        return;
      }
    }

    // Validate verse ranges
    const startVerse = validatedData.startVerse || progressLog.startVerse;
    const endVerse = validatedData.endVerse || progressLog.endVerse;
    if (startVerse > endVerse) {
      res.status(400).json({ message: "Start verse cannot be greater than end verse" });
      return;
    }

    const updatedLog = await ProgressLog.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    )
    .populate("studentId", "firstName lastName studentId")
    .populate("teacherId", "userId")
    .populate("surahId", "name surahNumber");

    res.json(updatedLog);
  } catch (error) {
    console.error("Update progress log error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deleteProgressLog = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, id: userId } = req.user!;

    const progressLog = await ProgressLog.findById(id);
    if (!progressLog) {
      res.status(404).json({ message: "Progress log not found" });
      return;
    }

    // Only the teacher who created the log or president can delete it
    if (role === "president") {
      // President can delete any log
    } else if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher || progressLog.teacherId.toString() !== teacher._id.toString()) {
        res.status(403).json({ message: "Access denied" });
        return;
      }
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    await ProgressLog.findByIdAndDelete(id);
    res.json({ message: "Progress log deleted successfully" });
  } catch (error) {
    console.error("Delete progress log error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getSurahs = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const surahs = await QuranSurah.find().sort({ surahNumber: 1 });
    res.json(surahs);
  } catch (error) {
    console.error("Get surahs error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getProgressStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;
    const { schoolId, studentId } = req.query;

    let studentQuery: any = {};

    // Build student query based on role
    if (role === "president") {
      if (schoolId) studentQuery.schoolId = schoolId;
    } else if (role === "director") {
      studentQuery.schoolId = userSchoolId;
    } else if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(404).json({ message: "Teacher record not found" });
        return;
      }
      const teacherGroups = await Group.find({ teacherId: teacher._id }).distinct("_id");
      const groupStudents = await Student.find({ groupId: { $in: teacherGroups } }).distinct("_id");
      studentQuery._id = { $in: groupStudents };
    }

    const students = await Student.find(studentQuery).distinct("_id");

    // Overall statistics
    const totalLogs = await ProgressLog.countDocuments({ studentId: { $in: students } });
    
    // Activity type distribution
    const activityStats = await ProgressLog.aggregate([
      { $match: { studentId: { $in: students } } },
      {
        $group: {
          _id: "$activityType",
          count: { $sum: 1 },
        }
      }
    ]);

    // Most active students
    const topStudents = await ProgressLog.aggregate([
      { $match: { studentId: { $in: students } } },
      {
        $group: {
          _id: "$studentId",
          logCount: { $sum: 1 },
        }
      },
      { $sort: { logCount: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "students",
          localField: "_id",
          foreignField: "_id",
          as: "student"
        }
      }
    ]);

    // Most memorized Surahs
    const topSurahs = await ProgressLog.aggregate([
      { 
        $match: { 
          studentId: { $in: students },
          activityType: "memorization"
        } 
      },
      {
        $group: {
          _id: "$surahId",
          count: { $sum: 1 },
        }
      },
      { $sort: { count: -1 } },
      { $limit: 10 },
      {
        $lookup: {
          from: "quransurahs",
          localField: "_id",
          foreignField: "_id",
          as: "surah"
        }
      }
    ]);

    res.json({
      totalLogs,
      activityStats,
      topStudents,
      topSurahs,
      totalStudents: students.length,
    });
  } catch (error) {
    console.error("Get progress stats error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// Helper function to calculate student statistics
async function calculateStudentStats(studentId: string) {
  const logs = await ProgressLog.find({ studentId }).populate("surahId");
  
  const totalLogs = logs.length;
  const activityCounts = {
    memorization: logs.filter(l => l.activityType === "memorization").length,
    revision: logs.filter(l => l.activityType === "revision").length,
    tajweed: logs.filter(l => l.activityType === "tajweed").length,
    other: logs.filter(l => l.activityType === "other").length,
  };

  // Calculate unique Surahs memorized
  const memorizedSurahs = new Set(
    logs
      .filter(l => l.activityType === "memorization")
      .map(l => l.surahId.toString())
  );

  // Calculate progress percentage (rough estimation)
  const totalVerses = 6236; // Total verses in Quran
  const versesMemorized = logs
    .filter(l => l.activityType === "memorization")
    .reduce((sum, log) => sum + (log.endVerse - log.startVerse + 1), 0);
  
  const completionPercentage = (versesMemorized / totalVerses) * 100;

  return {
    totalLogs,
    activityCounts,
    uniqueSurahsMemorized: memorizedSurahs.size,
    estimatedVersesMemorized: versesMemorized,
    completionPercentage: Math.min(Math.round(completionPercentage * 100) / 100, 100),
  };
}
