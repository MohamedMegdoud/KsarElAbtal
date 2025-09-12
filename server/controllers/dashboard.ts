import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { School } from "../models/School";
import { Student } from "../models/Student";
import { Teacher } from "../models/Teacher";
import { Payment } from "../models/Payment";
import { Attendance } from "../models/Attendance";
import { ProgressLog } from "../models/ProgressLog";
import { Group } from "../models/Group";

export const getDashboardStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;

    let stats: any = {};

    if (role === "president") {
      stats = await getPresidentStats();
    } else if (role === "director") {
      stats = await getDirectorStats(userSchoolId);
    } else if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(404).json({ message: "Teacher record not found" });
        return;
      }
      stats = await getTeacherStats(teacher._id.toString());
    } else if (role === "student") {
      stats = await getStudentStats(userId);
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    res.json(stats);
  } catch (error) {
    console.error("Get dashboard stats error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getRecentActivities = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;
    const { limit = 10 } = req.query;

    let activities = [];

    if (role === "president") {
      // Recent students across all schools
      const recentStudents = await Student.find({ status: "active" })
        .populate("schoolId", "name")
        .sort({ createdAt: -1 })
        .limit(Number(limit));
      
      activities = recentStudents.map(student => ({
        type: "student_registration",
        title: `طالب جديد: ${student.firstName} ${student.lastName}`,
        subtitle: (student.schoolId as any).name,
        date: student.createdAt,
        data: student,
      }));

    } else if (role === "director") {
      // Recent activities in director's school
      const recentStudents = await Student.find({ 
        schoolId: userSchoolId, 
        status: "active" 
      })
        .sort({ createdAt: -1 })
        .limit(Number(limit));

      activities = recentStudents.map(student => ({
        type: "student_registration",
        title: `طالب جديد: ${student.firstName} ${student.lastName}`,
        subtitle: student.studentId,
        date: student.createdAt,
        data: student,
      }));

    } else if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(404).json({ message: "Teacher record not found" });
        return;
      }

      // Recent progress logs by this teacher
      const recentProgress = await ProgressLog.find({ teacherId: teacher._id })
        .populate("studentId", "firstName lastName")
        .populate("surahId", "name")
        .sort({ createdAt: -1 })
        .limit(Number(limit));

      activities = recentProgress.map(log => ({
        type: "progress_log",
        title: `تقدم: ${(log.studentId as any).firstName} ${(log.studentId as any).lastName}`,
        subtitle: `${(log.surahId as any).name} - ${log.activityType}`,
        date: log.createdAt,
        data: log,
      }));
    }

    res.json(activities);
  } catch (error) {
    console.error("Get recent activities error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

// President dashboard statistics
async function getPresidentStats() {
  const [
    totalSchools,
    totalStudents,
    activeStudents,
    totalTeachers,
    monthlyRevenue,
    recentStudents,
    schoolPerformance,
    paymentStats,
    attendanceStats,
    progressStats
  ] = await Promise.all([
    School.countDocuments(),
    Student.countDocuments(),
    Student.countDocuments({ status: "active" }),
    Teacher.countDocuments(),
    Payment.aggregate([
      { 
        $match: { 
          status: "paid",
          date: { $gte: new Date(new Date().getFullYear(), new Date().getMonth(), 1).toISOString() }
        }
      },
      { $group: { _id: null, total: { $sum: "$amount" } } }
    ]),
    Student.find({ status: "active" })
      .populate("schoolId", "name")
      .sort({ createdAt: -1 })
      .limit(5),
    getSchoolPerformanceData(),
    getPaymentOverview(),
    getAttendanceOverview(),
    getProgressOverview()
  ]);

  return {
    overview: {
      totalSchools,
      totalStudents,
      activeStudents,
      totalTeachers,
      monthlyRevenue: monthlyRevenue[0]?.total || 0,
    },
    recentStudents,
    schoolPerformance,
    paymentStats,
    attendanceStats,
    progressStats,
  };
}

// Director dashboard statistics
async function getDirectorStats(schoolId: string) {
  const [
    schoolInfo,
    totalStudents,
    activeStudents,
    totalTeachers,
    totalGroups,
    recentStudents,
    schoolPayments,
    schoolAttendance,
    schoolProgress
  ] = await Promise.all([
    School.findById(schoolId).populate("directorId", "name"),
    Student.countDocuments({ schoolId }),
    Student.countDocuments({ schoolId, status: "active" }),
    Teacher.countDocuments({ schoolId }),
    Group.countDocuments({ schoolId }),
    Student.find({ schoolId, status: "active" })
      .sort({ createdAt: -1 })
      .limit(5),
    Payment.aggregate([
      {
        $lookup: {
          from: "students",
          localField: "studentId",
          foreignField: "_id",
          as: "student"
        }
      },
      { $match: { "student.schoolId": schoolId } },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      }
    ]),
    getSchoolAttendanceStats(schoolId),
    getSchoolProgressStats(schoolId)
  ]);

  return {
    school: schoolInfo,
    overview: {
      totalStudents,
      activeStudents,
      totalTeachers,
      totalGroups,
    },
    recentStudents,
    paymentStats: schoolPayments,
    attendanceStats: schoolAttendance,
    progressStats: schoolProgress,
  };
}

// Teacher dashboard statistics
async function getTeacherStats(teacherId: string) {
  const [
    teacherInfo,
    groups,
    totalStudents,
    recentProgress,
    attendanceStats,
    progressStats
  ] = await Promise.all([
    Teacher.findById(teacherId)
      .populate("userId", "name")
      .populate("schoolId", "name"),
    Group.find({ teacherId }).populate("schoolId", "name"),
    Student.countDocuments({ 
      groupId: { $in: await Group.find({ teacherId }).distinct("_id") }
    }),
    ProgressLog.find({ teacherId })
      .populate("studentId", "firstName lastName")
      .populate("surahId", "name")
      .sort({ createdAt: -1 })
      .limit(5),
    getTeacherAttendanceStats(teacherId),
    getTeacherProgressStats(teacherId)
  ]);

  return {
    teacher: teacherInfo,
    overview: {
      totalGroups: groups.length,
      totalStudents,
    },
    groups,
    recentProgress,
    attendanceStats,
    progressStats,
  };
}

// Student dashboard statistics
async function getStudentStats(studentId: string) {
  const [
    student,
    progressLogs,
    attendance,
    payments
  ] = await Promise.all([
    Student.findById(studentId)
      .populate("schoolId", "name")
      .populate("groupId", "name"),
    ProgressLog.find({ studentId })
      .populate("surahId", "name surahNumber")
      .sort({ createdAt: -1 })
      .limit(10),
    Attendance.find({ studentId })
      .sort({ date: -1 })
      .limit(30),
    Payment.find({ studentId })
      .sort({ createdAt: -1 })
      .limit(10)
  ]);

  const attendanceRate = attendance.length > 0 
    ? (attendance.filter(a => a.status === "present" || a.status === "late").length / attendance.length) * 100 
    : 0;

  return {
    student,
    overview: {
      totalProgressLogs: progressLogs.length,
      attendanceRate: Math.round(attendanceRate),
      recentPayments: payments.length,
    },
    recentProgress: progressLogs.slice(0, 5),
    attendanceHistory: attendance,
    paymentHistory: payments,
  };
}

// Helper functions for getting specific stats
async function getSchoolPerformanceData() {
  const schools = await School.find()
    .populate("directorId", "name")
    .sort({ createdAt: -1 })
    .limit(5);

  return Promise.all(schools.map(async (school) => {
    const [studentCount, teacherCount, attendanceRate, paymentRate] = await Promise.all([
      Student.countDocuments({ schoolId: school._id, status: "active" }),
      Teacher.countDocuments({ schoolId: school._id }),
      getSchoolAttendanceRate(school._id.toString()),
      getSchoolPaymentRate(school._id.toString())
    ]);

    return {
      school: school.toJSON(),
      studentCount,
      teacherCount,
      attendanceRate,
      paymentRate,
    };
  }));
}

async function getPaymentOverview() {
  const stats = await Payment.aggregate([
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 },
        totalAmount: { $sum: "$amount" }
      }
    }
  ]);

  return stats;
}

async function getAttendanceOverview() {
  const today = new Date().toISOString().split('T')[0];
  const stats = await Attendance.aggregate([
    { $match: { date: today } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
}

async function getProgressOverview() {
  const stats = await ProgressLog.aggregate([
    {
      $group: {
        _id: "$activityType",
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
}

async function getSchoolAttendanceStats(schoolId: string) {
  const schoolGroups = await Group.find({ schoolId }).distinct("_id");
  const today = new Date().toISOString().split('T')[0];
  
  const stats = await Attendance.aggregate([
    { $match: { groupId: { $in: schoolGroups }, date: today } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
}

async function getSchoolProgressStats(schoolId: string) {
  const schoolStudents = await Student.find({ schoolId }).distinct("_id");
  
  const stats = await ProgressLog.aggregate([
    { $match: { studentId: { $in: schoolStudents } } },
    {
      $group: {
        _id: "$activityType",
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
}

async function getTeacherAttendanceStats(teacherId: string) {
  const teacherGroups = await Group.find({ teacherId }).distinct("_id");
  const today = new Date().toISOString().split('T')[0];
  
  const stats = await Attendance.aggregate([
    { $match: { groupId: { $in: teacherGroups }, date: today } },
    {
      $group: {
        _id: "$status",
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
}

async function getTeacherProgressStats(teacherId: string) {
  const stats = await ProgressLog.aggregate([
    { $match: { teacherId } },
    {
      $group: {
        _id: "$activityType",
        count: { $sum: 1 }
      }
    }
  ]);

  return stats;
}

async function getSchoolAttendanceRate(schoolId: string): Promise<number> {
  const schoolGroups = await Group.find({ schoolId }).distinct("_id");
  const recentAttendance = await Attendance.find({ 
    groupId: { $in: schoolGroups },
    date: { $gte: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
  });

  if (recentAttendance.length === 0) return 0;

  const presentCount = recentAttendance.filter(a => a.status === "present" || a.status === "late").length;
  return Math.round((presentCount / recentAttendance.length) * 100);
}

async function getSchoolPaymentRate(schoolId: string): Promise<number> {
  const schoolStudents = await Student.find({ schoolId }).distinct("_id");
  const recentPayments = await Payment.find({ 
    studentId: { $in: schoolStudents },
    date: { $gte: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0] }
  });

  if (recentPayments.length === 0) return 0;

  const paidCount = recentPayments.filter(p => p.status === "paid").length;
  return Math.round((paidCount / recentPayments.length) * 100);
}
