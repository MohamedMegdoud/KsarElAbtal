import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { School } from "../models/School";
import { Student } from "../models/Student";
import { Teacher } from "../models/Teacher";
import { Payment } from "../models/Payment";
import { Attendance } from "../models/Attendance";
import { ProgressLog } from "../models/ProgressLog";
import { Group } from "../models/Group";
import { Surah } from "../models/Surah";

interface SchoolReport {
  school: {
    id: string;
    name: string;
    address: string;
  };
  students: {
    total: number;
    active: number;
    inactive: number;
  };
  teachers: {
    total: number;
  };
  groups: {
    total: number;
  };
  attendance: {
    totalSessions: number;
    averageAttendanceRate: number;
    presentToday: number;
    absentToday: number;
  };
  payments: {
    totalRevenue: number;
    monthlyRevenue: number;
    paidStudents: number;
    pendingStudents: number;
    overdueStudents: number;
  };
  progress: {
    totalLogs: number;
    averageSurahsCompleted: number;
    topPerformers: Array<{
      studentName: string;
      completedSurahs: number;
    }>;
  };
}

export const getSchoolReports = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { schoolId, startDate, endDate } = req.query;

    let schoolQuery: any = {};
    
    // Apply role-based school filtering
    if (role === "president") {
      if (schoolId) schoolQuery._id = schoolId;
    } else if (role === "director" || role === "teacher") {
      schoolQuery._id = userSchoolId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const schools = await School.find(schoolQuery);
    const reports: SchoolReport[] = [];

    for (const school of schools) {
      const schoolId = school._id.toString();

      // Get students data
      const totalStudents = await Student.countDocuments({ schoolId });
      const activeStudents = await Student.countDocuments({ schoolId, status: "active" });
      const inactiveStudents = await Student.countDocuments({ schoolId, status: "inactive" });

      // Get teachers count
      const totalTeachers = await Teacher.countDocuments({ schoolId });

      // Get groups count
      const totalGroups = await Group.countDocuments({ schoolId });

      // Get attendance data
      const students = await Student.find({ schoolId }).distinct("_id");
      let attendanceQuery: any = { studentId: { $in: students } };
      
      if (startDate || endDate) {
        attendanceQuery.date = {};
        if (startDate) attendanceQuery.date.$gte = startDate;
        if (endDate) attendanceQuery.date.$lte = endDate;
      }

      const totalAttendanceSessions = await Attendance.countDocuments(attendanceQuery);
      const presentSessions = await Attendance.countDocuments({ ...attendanceQuery, status: "present" });
      const averageAttendanceRate = totalAttendanceSessions > 0 ? (presentSessions / totalAttendanceSessions) * 100 : 0;

      // Today's attendance
      const today = new Date().toISOString().split('T')[0];
      const presentToday = await Attendance.countDocuments({ 
        studentId: { $in: students }, 
        date: today, 
        status: "present" 
      });
      const absentToday = await Attendance.countDocuments({ 
        studentId: { $in: students }, 
        date: today, 
        status: "absent" 
      });

      // Get payments data
      let paymentQuery: any = { studentId: { $in: students } };
      if (startDate || endDate) {
        paymentQuery.date = {};
        if (startDate) paymentQuery.date.$gte = startDate;
        if (endDate) paymentQuery.date.$lte = endDate;
      }

      const paymentStats = await Payment.aggregate([
        { $match: paymentQuery },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 },
            totalAmount: { $sum: "$amount" },
          }
        }
      ]);

      const totalRevenue = paymentStats.find(p => p._id === "paid")?.totalAmount || 0;
      const paidStudents = paymentStats.find(p => p._id === "paid")?.count || 0;
      const pendingStudents = paymentStats.find(p => p._id === "pending")?.count || 0;
      const overdueStudents = paymentStats.find(p => p._id === "overdue")?.count || 0;

      // Monthly revenue
      const currentMonth = new Date().toISOString().slice(0, 7); // YYYY-MM
      const monthlyRevenue = await Payment.aggregate([
        {
          $match: {
            studentId: { $in: students },
            status: "paid",
            date: { $regex: `^${currentMonth}` }
          }
        },
        { $group: { _id: null, total: { $sum: "$amount" } } }
      ]);

      // Get progress data
      let progressQuery: any = { studentId: { $in: students } };
      if (startDate || endDate) {
        progressQuery.date = {};
        if (startDate) progressQuery.date.$gte = startDate;
        if (endDate) progressQuery.date.$lte = endDate;
      }

      const totalProgressLogs = await ProgressLog.countDocuments(progressQuery);

      // Average surahs completed per student
      const completedSurahs = await ProgressLog.aggregate([
        { $match: { ...progressQuery, activityType: "completed" } },
        { $group: { _id: "$surahId" } },
        { $count: "total" }
      ]);

      const averageSurahsCompleted = students.length > 0 ? 
        (completedSurahs[0]?.total || 0) / students.length : 0;

      // Top performers
      const topPerformers = await ProgressLog.aggregate([
        { $match: { ...progressQuery, activityType: "completed" } },
        {
          $group: {
            _id: "$studentId",
            completedSurahs: { $sum: 1 }
          }
        },
        { $sort: { completedSurahs: -1 } },
        { $limit: 5 },
        {
          $lookup: {
            from: "students",
            localField: "_id",
            foreignField: "_id",
            as: "student"
          }
        },
        {
          $project: {
            studentName: { $concat: [{ $arrayElemAt: ["$student.firstName", 0] }, " ", { $arrayElemAt: ["$student.lastName", 0] }] },
            completedSurahs: 1
          }
        }
      ]);

      const schoolReport: SchoolReport = {
        school: {
          id: school._id.toString(),
          name: school.name,
          address: school.address
        },
        students: {
          total: totalStudents,
          active: activeStudents,
          inactive: inactiveStudents
        },
        teachers: {
          total: totalTeachers
        },
        groups: {
          total: totalGroups
        },
        attendance: {
          totalSessions: totalAttendanceSessions,
          averageAttendanceRate: Math.round(averageAttendanceRate * 100) / 100,
          presentToday,
          absentToday
        },
        payments: {
          totalRevenue,
          monthlyRevenue: monthlyRevenue[0]?.total || 0,
          paidStudents,
          pendingStudents,
          overdueStudents
        },
        progress: {
          totalLogs: totalProgressLogs,
          averageSurahsCompleted: Math.round(averageSurahsCompleted * 100) / 100,
          topPerformers: topPerformers.map(p => ({
            studentName: p.studentName,
            completedSurahs: p.completedSurahs
          }))
        }
      };

      reports.push(schoolReport);
    }

    res.json({
      reports,
      summary: {
        totalSchools: reports.length,
        totalStudents: reports.reduce((sum, r) => sum + r.students.total, 0),
        totalTeachers: reports.reduce((sum, r) => sum + r.teachers.total, 0),
        totalRevenue: reports.reduce((sum, r) => sum + r.payments.totalRevenue, 0),
        overallAttendanceRate: reports.length > 0 ? 
          reports.reduce((sum, r) => sum + r.attendance.averageAttendanceRate, 0) / reports.length : 0
      }
    });
  } catch (error) {
    console.error("Get school reports error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getStudentProgressReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { studentId, schoolId, startDate, endDate } = req.query;

    let studentQuery: any = {};
    
    // Apply role-based filtering
    if (role === "president") {
      if (schoolId) studentQuery.schoolId = schoolId;
      if (studentId) studentQuery._id = studentId;
    } else if (role === "director" || role === "teacher") {
      studentQuery.schoolId = userSchoolId;
      if (studentId) studentQuery._id = studentId;
    } else if (role === "student") {
      // Students can only see their own progress
      studentQuery._id = req.user!.id;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const students = await Student.find(studentQuery)
      .populate("schoolId", "name")
      .populate("groupId", "name");

    const reports = [];

    for (const student of students) {
      let progressQuery: any = { studentId: student._id };
      
      if (startDate || endDate) {
        progressQuery.date = {};
        if (startDate) progressQuery.date.$gte = startDate;
        if (endDate) progressQuery.date.$lte = endDate;
      }

      // Get all progress logs for this student
      const progressLogs = await ProgressLog.find(progressQuery)
        .populate("surahId", "name number")
        .sort({ date: -1 });

      // Group by surah and activity type
      const surahProgress = await ProgressLog.aggregate([
        { $match: progressQuery },
        {
          $group: {
            _id: {
              surahId: "$surahId",
              activityType: "$activityType"
            },
            count: { $sum: 1 },
            latestDate: { $max: "$date" },
            totalVerses: { $sum: "$versesCount" }
          }
        },
        {
          $lookup: {
            from: "surahs",
            localField: "_id.surahId",
            foreignField: "_id",
            as: "surah"
          }
        },
        {
          $group: {
            _id: "$_id.surahId",
            surahName: { $first: { $arrayElemAt: ["$surah.name", 0] } },
            surahNumber: { $first: { $arrayElemAt: ["$surah.number", 0] } },
            completed: {
              $sum: {
                $cond: [{ $eq: ["$_id.activityType", "completed"] }, 1, 0]
              }
            },
            reviewed: {
              $sum: {
                $cond: [{ $eq: ["$_id.activityType", "reviewed"] }, 1, 0]
              }
            },
            memorized: {
              $sum: {
                $cond: [{ $eq: ["$_id.activityType", "memorized"] }, 1, 0]
              }
            },
            totalVerses: { $sum: "$totalVerses" },
            latestActivity: { $max: "$latestDate" }
          }
        },
        { $sort: { surahNumber: 1 } }
      ]);

      // Get attendance for this student
      const attendanceStats = await Attendance.aggregate([
        { $match: { studentId: student._id, date: { $gte: startDate || "2020-01-01", $lte: endDate || new Date().toISOString().split('T')[0] } } },
        {
          $group: {
            _id: "$status",
            count: { $sum: 1 }
          }
        }
      ]);

      const presentCount = attendanceStats.find(a => a._id === "present")?.count || 0;
      const absentCount = attendanceStats.find(a => a._id === "absent")?.count || 0;
      const totalSessions = presentCount + absentCount;
      const attendanceRate = totalSessions > 0 ? (presentCount / totalSessions) * 100 : 0;

      reports.push({
        student: {
          id: student._id.toString(),
          name: `${student.firstName} ${student.lastName}`,
          studentId: student.studentId,
          school: (student.schoolId as any)?.name || "Unknown",
          group: (student.groupId as any)?.name || "No Group",
          phone: student.parentPhone,
          status: student.status
        },
        progress: {
          totalSurahs: surahProgress.length,
          completedSurahs: surahProgress.filter(s => s.completed > 0).length,
          memorizedSurahs: surahProgress.filter(s => s.memorized > 0).length,
          reviewedSurahs: surahProgress.filter(s => s.reviewed > 0).length,
          totalVerses: surahProgress.reduce((sum, s) => sum + (s.totalVerses || 0), 0),
          surahDetails: surahProgress,
          recentActivities: progressLogs.slice(0, 10).map(log => ({
            date: log.date,
            activity: log.activityType,
            surah: (log.surahId as any)?.name || "Unknown",
            verses: log.versesCount,
            notes: log.notes
          }))
        },
        attendance: {
          totalSessions,
          presentSessions: presentCount,
          absentSessions: absentCount,
          attendanceRate: Math.round(attendanceRate * 100) / 100
        }
      });
    }

    res.json({ reports });
  } catch (error) {
    console.error("Get student progress report error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getFinancialReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { schoolId, startDate, endDate, period = "month" } = req.query;

    let studentQuery: any = {};
    
    // Apply role-based filtering
    if (role === "president") {
      if (schoolId) studentQuery.schoolId = schoolId;
    } else if (role === "director" || role === "teacher") {
      studentQuery.schoolId = userSchoolId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const students = await Student.find(studentQuery).distinct("_id");
    
    let paymentQuery: any = { studentId: { $in: students } };
    if (startDate || endDate) {
      paymentQuery.date = {};
      if (startDate) paymentQuery.date.$gte = startDate;
      if (endDate) paymentQuery.date.$lte = endDate;
    }

    // Overall financial stats
    const financialStats = await Payment.aggregate([
      { $match: paymentQuery },
      {
        $group: {
          _id: {
            status: "$status",
            method: "$method",
            subscriptionType: "$subscriptionType"
          },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" }
        }
      }
    ]);

    // Revenue by period
    let periodRevenue = [];
    if (period === "month") {
      periodRevenue = await Payment.aggregate([
        { $match: { ...paymentQuery, status: "paid" } },
        {
          $group: {
            _id: { $substr: ["$date", 0, 7] }, // YYYY-MM
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        },
        { $sort: { "_id": 1 } }
      ]);
    } else if (period === "week") {
      periodRevenue = await Payment.aggregate([
        { $match: { ...paymentQuery, status: "paid" } },
        {
          $group: {
            _id: { $substr: ["$date", 0, 10] }, // YYYY-MM-DD
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 }
          }
        },
        { $sort: { "_id": 1 } }
      ]);
    }

    // Outstanding payments
    const outstandingPayments = await Payment.find({ 
      ...paymentQuery, 
      status: { $in: ["pending", "overdue"] } 
    })
      .populate("studentId", "firstName lastName studentId")
      .sort({ date: 1 });

    // Revenue by school (for presidents)
    let revenueBySchool = [];
    if (role === "president") {
      revenueBySchool = await Payment.aggregate([
        { $match: paymentQuery },
        {
          $lookup: {
            from: "students",
            localField: "studentId",
            foreignField: "_id",
            as: "student"
          }
        },
        {
          $lookup: {
            from: "schools",
            localField: "student.schoolId",
            foreignField: "_id",
            as: "school"
          }
        },
        {
          $group: {
            _id: { $arrayElemAt: ["$school._id", 0] },
            schoolName: { $first: { $arrayElemAt: ["$school.name", 0] } },
            totalRevenue: { $sum: "$amount" },
            paidAmount: {
              $sum: {
                $cond: [{ $eq: ["$status", "paid"] }, "$amount", 0]
              }
            },
            pendingAmount: {
              $sum: {
                $cond: [{ $eq: ["$status", "pending"] }, "$amount", 0]
              }
            },
            overdueAmount: {
              $sum: {
                $cond: [{ $eq: ["$status", "overdue"] }, "$amount", 0]
              }
            },
            paymentCount: { $sum: 1 }
          }
        },
        { $sort: { totalRevenue: -1 } }
      ]);
    }

    // Calculate totals
    const totalRevenue = financialStats
      .filter(s => s._id.status === "paid")
      .reduce((sum, s) => sum + s.totalAmount, 0);
    
    const pendingAmount = financialStats
      .filter(s => s._id.status === "pending")
      .reduce((sum, s) => sum + s.totalAmount, 0);
    
    const overdueAmount = financialStats
      .filter(s => s._id.status === "overdue")
      .reduce((sum, s) => sum + s.totalAmount, 0);

    res.json({
      summary: {
        totalRevenue,
        pendingAmount,
        overdueAmount,
        totalStudents: students.length,
        collectionRate: totalRevenue > 0 ? (totalRevenue / (totalRevenue + pendingAmount + overdueAmount)) * 100 : 0
      },
      periodRevenue,
      paymentMethods: financialStats.filter(s => s._id.status === "paid"),
      subscriptionTypes: financialStats,
      outstandingPayments: outstandingPayments.map(payment => ({
        id: payment._id,
        receiptNumber: payment.receiptNumber,
        student: `${(payment.studentId as any).firstName} ${(payment.studentId as any).lastName}`,
        studentId: (payment.studentId as any).studentId,
        amount: payment.amount,
        dueDate: payment.date,
        status: payment.status,
        daysPastDue: payment.status === "overdue" ? 
          Math.floor((new Date().getTime() - new Date(payment.date).getTime()) / (1000 * 3600 * 24)) : 0
      })),
      revenueBySchool: role === "president" ? revenueBySchool : []
    });
  } catch (error) {
    console.error("Get financial report error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getAttendanceReport = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { studentId, groupId, schoolId, startDate, endDate } = req.query;

    let studentQuery: any = {};
    
    // Apply role-based filtering
    if (role === "president") {
      if (schoolId) studentQuery.schoolId = schoolId;
    } else if (role === "director" || role === "teacher") {
      studentQuery.schoolId = userSchoolId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    if (groupId) studentQuery.groupId = groupId;
    if (studentId) studentQuery._id = studentId;

    const students = await Student.find(studentQuery)
      .populate("schoolId", "name")
      .populate("groupId", "name");

    let attendanceQuery: any = { 
      studentId: { $in: students.map(s => s._id) }
    };
    
    if (startDate || endDate) {
      attendanceQuery.date = {};
      if (startDate) attendanceQuery.date.$gte = startDate;
      if (endDate) attendanceQuery.date.$lte = endDate;
    }

    // Overall attendance statistics
    const attendanceStats = await Attendance.aggregate([
      { $match: attendanceQuery },
      {
        $group: {
          _id: {
            studentId: "$studentId",
            status: "$status"
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: "$_id.studentId",
          present: {
            $sum: {
              $cond: [{ $eq: ["$_id.status", "present"] }, "$count", 0]
            }
          },
          absent: {
            $sum: {
              $cond: [{ $eq: ["$_id.status", "absent"] }, "$count", 0]
            }
          },
          late: {
            $sum: {
              $cond: [{ $eq: ["$_id.status", "late"] }, "$count", 0]
            }
          }
        }
      }
    ]);

    // Daily attendance summary
    const dailyAttendance = await Attendance.aggregate([
      { $match: attendanceQuery },
      {
        $group: {
          _id: {
            date: "$date",
            status: "$status"
          },
          count: { $sum: 1 }
        }
      },
      {
        $group: {
          _id: "$_id.date",
          present: {
            $sum: {
              $cond: [{ $eq: ["$_id.status", "present"] }, "$count", 0]
            }
          },
          absent: {
            $sum: {
              $cond: [{ $eq: ["$_id.status", "absent"] }, "$count", 0]
            }
          },
          late: {
            $sum: {
              $cond: [{ $eq: ["$_id.status", "late"] }, "$count", 0]
            }
          }
        }
      },
      { $sort: { "_id": 1 } }
    ]);

    // Student-wise attendance report
    const studentReports = students.map(student => {
      const studentStats = attendanceStats.find(s => s._id.toString() === student._id.toString());
      const present = studentStats?.present || 0;
      const absent = studentStats?.absent || 0;
      const late = studentStats?.late || 0;
      const total = present + absent + late;
      const attendanceRate = total > 0 ? (present / total) * 100 : 0;

      return {
        student: {
          id: student._id.toString(),
          name: `${student.firstName} ${student.lastName}`,
          studentId: student.studentId,
          school: (student.schoolId as any)?.name || "Unknown",
          group: (student.groupId as any)?.name || "No Group"
        },
        attendance: {
          totalSessions: total,
          presentSessions: present,
          absentSessions: absent,
          lateSessions: late,
          attendanceRate: Math.round(attendanceRate * 100) / 100
        }
      };
    });

    // Calculate overall statistics
    const totalSessions = attendanceStats.reduce((sum, s) => sum + s.present + s.absent + s.late, 0);
    const totalPresent = attendanceStats.reduce((sum, s) => sum + s.present, 0);
    const overallAttendanceRate = totalSessions > 0 ? (totalPresent / totalSessions) * 100 : 0;

    res.json({
      summary: {
        totalStudents: students.length,
        totalSessions,
        overallAttendanceRate: Math.round(overallAttendanceRate * 100) / 100,
        averageSessionsPerStudent: students.length > 0 ? Math.round(totalSessions / students.length) : 0
      },
      dailyAttendance: dailyAttendance.map(day => ({
        date: day._id,
        present: day.present,
        absent: day.absent,
        late: day.late,
        total: day.present + day.absent + day.late,
        attendanceRate: (day.present + day.absent + day.late) > 0 ? 
          (day.present / (day.present + day.absent + day.late)) * 100 : 0
      })),
      studentReports: studentReports.sort((a, b) => b.attendance.attendanceRate - a.attendance.attendanceRate)
    });
  } catch (error) {
    console.error("Get attendance report error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};