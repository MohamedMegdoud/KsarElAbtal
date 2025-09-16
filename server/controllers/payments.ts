import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { Payment } from "../models/Payment";
import { Student } from "../models/Student";
import { School } from "../models/School";
import { insertPaymentSchema } from "@shared/schema";

export const getPayments = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { status, studentId, schoolId, page = 1, limit = 20, startDate, endDate } = req.query;

    let studentQuery: any = {};

    // Build student query based on user role
    if (role === "president") {
      if (schoolId) studentQuery.schoolId = schoolId;
    } else if (role === "director" || role === "teacher") {
      studentQuery.schoolId = userSchoolId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    // Get students based on access
    const students = await Student.find(studentQuery).distinct("_id");
    
    let query: any = { studentId: { $in: students } };
    
    if (status) query.status = status;
    if (studentId) query.studentId = studentId;

    // Add date filters
    if (startDate || endDate) {
      query.date = {};
      if (startDate) query.date.$gte = startDate;
      if (endDate) query.date.$lte = endDate;
    }

    const skip = (Number(page) - 1) * Number(limit);
    const payments = await Payment.find(query)
      .populate("studentId", "firstName lastName studentId")
      .sort({ date: -1, createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Payment.countDocuments(query);

    res.json({
      payments,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error("Get payments error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const payment = await Payment.findById(id)
      .populate({
        path: "studentId",
        select: "firstName lastName studentId schoolId",
        populate: {
          path: "schoolId",
          select: "name location"
        }
      });

    if (!payment) {
      res.status(404).json({ message: "Payment not found" });
      return;
    }

    // Check access permissions
    const studentSchoolId = (payment.studentId as any).schoolId._id.toString();
    if (role !== "president" && studentSchoolId !== userSchoolId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    res.json(payment);
  } catch (error) {
    console.error("Get payment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createPayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const validatedData = insertPaymentSchema.parse(req.body);

    // Validate student exists and check access
    const student = await Student.findById(validatedData.studentId);
    if (!student) {
      res.status(400).json({ message: "Invalid student ID" });
      return;
    }

    // Check school access (compare raw schoolId, not populated)
    if (role !== "president" && student.schoolId.toString() !== userSchoolId) {
      res.status(403).json({ message: "Access denied to this student" });
      return;
    }

    const payment = new Payment(validatedData);
    await payment.save();

    const populatedPayment = await Payment.findById(payment._id)
      .populate("studentId", "firstName lastName studentId");

    res.status(201).json(populatedPayment);
  } catch (error) {
    console.error("Create payment error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const updatePayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const payment = await Payment.findById(id).populate("studentId", "schoolId");
    if (!payment) {
      res.status(404).json({ message: "Payment not found" });
      return;
    }

    // Check access permissions
    const studentSchoolId = (payment.studentId as any).schoolId.toString();
    if (role !== "president" && studentSchoolId !== userSchoolId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const updateData = { ...req.body };
    delete updateData.receiptNumber; // Don't allow updating auto-generated receipt number

    const partialSchema = insertPaymentSchema.partial();
    const validatedData = partialSchema.parse(updateData);

    const updatedPayment = await Payment.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    ).populate("studentId", "firstName lastName studentId");

    res.json(updatedPayment);
  } catch (error) {
    console.error("Update payment error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deletePayment = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const payment = await Payment.findById(id).populate("studentId", "schoolId");
    if (!payment) {
      res.status(404).json({ message: "Payment not found" });
      return;
    }

    // Check access permissions (only president can delete payments)
    if (role !== "president") {
      res.status(403).json({ message: "Only presidents can delete payments" });
      return;
    }

    await Payment.findByIdAndDelete(id);
    res.json({ message: "Payment deleted successfully" });
  } catch (error) {
    console.error("Delete payment error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getPaymentStats = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { schoolId, startDate, endDate, period = "month" } = req.query;

    let studentQuery: any = {};

    // Build student query based on role
    if (role === "president") {
      if (schoolId) studentQuery.schoolId = schoolId;
    } else if (role === "director" || role === "teacher") {
      studentQuery.schoolId = userSchoolId;
    }

    const students = await Student.find(studentQuery).distinct("_id");
    let matchQuery: any = { studentId: { $in: students } };

    // Add date filters
    if (startDate || endDate) {
      matchQuery.date = {};
      if (startDate) matchQuery.date.$gte = startDate;
      if (endDate) matchQuery.date.$lte = endDate;
    }

    // Aggregate payment statistics
    const stats = await Payment.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: {
            status: "$status",
            subscriptionType: "$subscriptionType",
          },
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
        }
      }
    ]);

    // Calculate totals by status
    const statusStats = await Payment.aggregate([
      { $match: matchQuery },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          totalAmount: { $sum: "$amount" },
        }
      }
    ]);

    // Calculate monthly revenue trend if requested
    let revenueTrend = [];
    if (period === "month") {
      revenueTrend = await Payment.aggregate([
        { 
          $match: { 
            ...matchQuery,
            status: "paid"
          }
        },
        {
          $group: {
            _id: {
              month: { $substr: ["$date", 0, 7] } // YYYY-MM format
            },
            totalAmount: { $sum: "$amount" },
            count: { $sum: 1 },
          }
        },
        { $sort: { "_id.month": 1 } }
      ]);
    }

    const totalPaid = statusStats.find(s => s._id === "paid")?.totalAmount || 0;
    const totalPending = statusStats.find(s => s._id === "pending")?.totalAmount || 0;
    const totalOverdue = statusStats.find(s => s._id === "overdue")?.totalAmount || 0;

    res.json({
      stats,
      statusStats,
      revenueTrend,
      summary: {
        totalPaid,
        totalPending,
        totalOverdue,
        totalRevenue: totalPaid,
        paymentRate: totalPaid > 0 ? (totalPaid / (totalPaid + totalPending + totalOverdue)) * 100 : 0,
      },
    });
  } catch (error) {
    console.error("Get payment stats error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
