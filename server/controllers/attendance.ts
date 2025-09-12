import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { Attendance } from "../models/Attendance";
import { Student } from "../models/Student";
import { Group } from "../models/Group";
import { Teacher } from "../models/Teacher";
import { insertAttendanceSchema } from "@shared/schema";

export const getAttendance = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;
    const { date, groupId, studentId, page = 1, limit = 50 } = req.query;

    let query: any = {};

    // Build query based on user role and filters
    if (role === "president") {
      // Presidents can see all attendance
      if (date) query.date = date;
      if (groupId) query.groupId = groupId;
      if (studentId) query.studentId = studentId;
    } else if (role === "director") {
      // Directors can see attendance for their school
      const schoolGroups = await Group.find({ schoolId: userSchoolId }).distinct("_id");
      query.groupId = { $in: schoolGroups };
      
      if (date) query.date = date;
      if (groupId && schoolGroups.some(id => id.toString() === groupId)) {
        query.groupId = groupId;
      }
      if (studentId) query.studentId = studentId;
    } else if (role === "teacher") {
      // Teachers can only see attendance for their groups
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(404).json({ message: "Teacher record not found" });
        return;
      }

      const teacherGroups = await Group.find({ teacherId: teacher._id }).distinct("_id");
      query.groupId = { $in: teacherGroups };
      query.teacherId = teacher._id;

      if (date) query.date = date;
      if (groupId && teacherGroups.some(id => id.toString() === groupId)) {
        query.groupId = groupId;
      }
      if (studentId) query.studentId = studentId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const attendance = await Attendance.find(query)
      .populate("studentId", "firstName lastName studentId")
      .populate("groupId", "name")
      .populate("teacherId", "userId")
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Attendance.countDocuments(query);

    res.json({
      attendance,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error("Get attendance error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const markAttendance = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, id: userId } = req.user!;
    const { groupId, date, attendanceRecords } = req.body;

    // Only teachers can mark attendance
    if (role !== "teacher") {
      res.status(403).json({ message: "Only teachers can mark attendance" });
      return;
    }

    // Validate teacher and group
    const teacher = await Teacher.findOne({ userId });
    if (!teacher) {
      res.status(404).json({ message: "Teacher record not found" });
      return;
    }

    const group = await Group.findById(groupId);
    if (!group || group.teacherId.toString() !== teacher._id.toString()) {
      res.status(403).json({ message: "Access denied to this group" });
      return;
    }

    if (!Array.isArray(attendanceRecords) || attendanceRecords.length === 0) {
      res.status(400).json({ message: "Attendance records are required" });
      return;
    }

    const results = [];
    const errors = [];

    for (const record of attendanceRecords) {
      try {
        const attendanceData = {
          studentId: record.studentId,
          groupId: groupId,
          teacherId: teacher._id.toString(),
          date: date,
          status: record.status,
          notes: record.notes,
        };

        const validatedData = insertAttendanceSchema.parse(attendanceData);

        // Check if student belongs to this group
        const student = await Student.findById(record.studentId);
        if (!student || student.groupId?.toString() !== groupId) {
          errors.push({
            studentId: record.studentId,
            error: "Student not found in this group"
          });
          continue;
        }

        // Update or create attendance record
        const existingAttendance = await Attendance.findOne({
          studentId: record.studentId,
          date: date,
        });

        let attendanceRecord;
        if (existingAttendance) {
          attendanceRecord = await Attendance.findByIdAndUpdate(
            existingAttendance._id,
            validatedData,
            { new: true, runValidators: true }
          );
        } else {
          attendanceRecord = new Attendance(validatedData);
          await attendanceRecord.save();
        }

        results.push(attendanceRecord);
      } catch (error) {
        errors.push({
          studentId: record.studentId,
          error: error.message || "Failed to process attendance"
        });
      }
    }

    res.json({
      success: results.length,
      errors: errors.length,
      results,
      errors,
    });
  } catch (error) {
    console.error("Mark attendance error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAttendanceByGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { groupId } = req.params;
    const { date } = req.query;
    const { role, schoolId: userSchoolId, id: userId } = req.user!;

    // Validate group access
    const group = await Group.findById(groupId).populate("schoolId", "name");
    if (!group) {
      res.status(404).json({ message: "Group not found" });
      return;
    }

    // Check permissions
    if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher || group.teacherId.toString() !== teacher._id.toString()) {
        res.status(403).json({ message: "Access denied to this group" });
        return;
      }
    } else if (role === "director") {
      if (group.schoolId.toString() !== userSchoolId) {
        res.status(403).json({ message: "Access denied to this group" });
        return;
      }
    }

    // Get students in the group
    const students = await Student.find({ 
      groupId: groupId,
      status: "active"
    }).sort({ firstName: 1, lastName: 1 });

    // Get attendance records for the specified date
    const attendanceQuery: any = { groupId };
    if (date) {
      attendanceQuery.date = date;
    }

    const attendanceRecords = await Attendance.find(attendanceQuery)
      .populate("studentId", "firstName lastName studentId");

    // Merge student and attendance data
    const studentsWithAttendance = students.map(student => {
      const attendance = attendanceRecords.find(
        att => att.studentId._id.toString() === student._id.toString() && 
              (!date || att.date === date)
      );

      return {
        student: student.toJSON(),
        attendance: attendance ? attendance.toJSON() : null,
      };
    });

    res.json({
      group: group.toJSON(),
      date,
      studentsWithAttendance,
    });
  } catch (error) {
    console.error("Get attendance by group error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAttendanceStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;
    const { startDate, endDate, schoolId: filterSchoolId } = req.query;

    let matchQuery: any = {};

    // Build match query based on role
    if (role === "president") {
      if (filterSchoolId) {
        const schoolGroups = await Group.find({ schoolId: filterSchoolId }).distinct("_id");
        matchQuery.groupId = { $in: schoolGroups };
      }
    } else if (role === "director") {
      const schoolGroups = await Group.find({ schoolId: userSchoolId }).distinct("_id");
      matchQuery.groupId = { $in: schoolGroups };
    } else if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(404).json({ message: "Teacher record not found" });
        return;
      }
      const teacherGroups = await Group.find({ teacherId: teacher._id }).distinct("_id");
      matchQuery.groupId = { $in: teacherGroups };
    }

    // Add date filters
    if (startDate || endDate) {
      matchQuery.date = {};
      if (startDate) matchQuery.date.$gte = startDate;
      if (endDate) matchQuery.date.$lte = endDate;
    }

    // Aggregate attendance statistics
    const stats = await Attendance.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
        }
      }
    ]);

    // Calculate overall statistics
    const totalRecords = stats.reduce((sum, stat) => sum + stat.count, 0);
    const presentCount = stats.find(s => s._id === "present")?.count || 0;
    const absentCount = stats.find(s => s._id === "absent")?.count || 0;
    const lateCount = stats.find(s => s._id === "late")?.count || 0;
    const excusedCount = stats.find(s => s._id === "excused")?.count || 0;

    const attendanceRate = totalRecords > 0 ? (presentCount + lateCount) / totalRecords * 100 : 0;

    res.json({
      totalRecords,
      presentCount,
      absentCount,
      lateCount,
      excusedCount,
      attendanceRate: Math.round(attendanceRate * 100) / 100,
      stats,
    });
  } catch (error) {
    console.error("Get attendance stats error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
