import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { Teacher } from "../models/Teacher";
import { User } from "../models/User";
import { School } from "../models/School";
import { Group } from "../models/Group";
import { Student } from "../models/Student";
import { insertTeacherSchema } from "@shared/schema";

export const getTeachers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { schoolId, search, page = 1, limit = 20 } = req.query;

    let query: any = {};

    if (role === "president") {
      // Presidents can see all teachers or filter by school
      if (schoolId) query.schoolId = schoolId;
    } else if (role === "director") {
      // Directors can only see teachers from their school
      query.schoolId = userSchoolId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    // Add database-level search if provided
    if (search) {
      const searchRegex = { $regex: search, $options: "i" };
      
      // Find matching user IDs (convert ObjectIds to strings)
      const matchingUserIds = await User.find({
        $or: [
          { name: searchRegex },
          { username: searchRegex },
          { email: searchRegex }
        ]
      }).distinct("_id");
      const matchingUsers = matchingUserIds.map(String);

      // Find matching school IDs (convert ObjectIds to strings)
      const matchingSchoolIds = await School.find({
        name: searchRegex
      }).distinct("_id");
      const matchingSchools = matchingSchoolIds.map(String);

      // Add search condition to teacher query
      query.$or = [
        { userId: { $in: matchingUsers } },
        { schoolId: { $in: matchingSchools } }
      ];
    }

    // Get total count for pagination
    const total = await Teacher.countDocuments(query);
    
    // Get paginated teachers with database-level pagination
    const skip = (Number(page) - 1) * Number(limit);
    const teachers = await Teacher.find(query)
      .populate("userId", "name username email")
      .populate("schoolId", "name location")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    // Transform teachers to match frontend expectations (fix ID mapping)
    const teachersWithStats = teachers.map((teacher: any) => ({
      ...teacher,
      id: teacher._id.toString(),
      userId: {
        ...teacher.userId,
        id: teacher.userId._id.toString(),
      },
      schoolId: {
        ...teacher.schoolId,
        id: teacher.schoolId._id.toString(),
      },
      groupCount: 0, // TODO: Implement efficient aggregation later
      studentCount: 0, // TODO: Implement efficient aggregation later
    }));

    res.json({
      teachers: teachersWithStats,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error("Get teachers error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getTeacher = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const teacher = await Teacher.findById(id)
      .populate("userId", "name username email")
      .populate("schoolId", "name location");

    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    // Check access permissions (fix populated object comparison)
    if (role !== "president" && (teacher.schoolId as any)._id?.toString() !== userSchoolId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    // Get teacher's groups and students
    const groups = await Group.find({ teacherId: id })
      .populate("schoolId", "name");
    
    const groupIds = groups.map(g => g._id);
    const students = await Student.find({ groupId: { $in: groupIds } })
      .populate("schoolId", "name")
      .populate("groupId", "name");

    res.json({
      ...teacher.toJSON(),
      groups,
      students,
      groupCount: groups.length,
      studentCount: students.length,
    });
  } catch (error) {
    console.error("Get teacher error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createTeacher = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;

    // Only presidents and directors can create teachers
    if (role !== "president" && role !== "director") {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const validatedData = insertTeacherSchema.parse(req.body);

    // Directors can only create teachers for their own school
    if (role === "director" && validatedData.schoolId !== userSchoolId) {
      res.status(403).json({ message: "Access denied to this school" });
      return;
    }

    // Validate user exists and has teacher role
    const user = await User.findById(validatedData.userId);
    if (!user) {
      res.status(400).json({ message: "Invalid user ID" });
      return;
    }

    if (user.role !== "teacher") {
      res.status(400).json({ message: "User must have teacher role" });
      return;
    }

    // Check if user is already a teacher at another school
    const existingTeacher = await Teacher.findOne({ userId: validatedData.userId });
    if (existingTeacher) {
      res.status(400).json({ message: "User is already a teacher at another school" });
      return;
    }

    const teacher = new Teacher(validatedData);
    await teacher.save();

    // Update user's schoolId
    await User.findByIdAndUpdate(validatedData.userId, { schoolId: validatedData.schoolId });

    const populatedTeacher = await Teacher.findById(teacher._id)
      .populate("userId", "name username email")
      .populate("schoolId", "name location");

    res.status(201).json(populatedTeacher);
  } catch (error: any) {
    console.error("Create teacher error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const updateTeacher = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const teacher = await Teacher.findById(id);
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    // Check access permissions
    if (role !== "president" && teacher.schoolId.toString() !== userSchoolId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const partialSchema = insertTeacherSchema.partial();
    const validatedData = partialSchema.parse(req.body);

    // If changing school, validate access and update user's schoolId
    if (validatedData.schoolId && validatedData.schoolId !== teacher.schoolId.toString()) {
      if (role === "director" && validatedData.schoolId !== userSchoolId) {
        res.status(403).json({ message: "Directors can only move teachers to their own school" });
        return;
      }

      await User.findByIdAndUpdate(teacher.userId, { schoolId: validatedData.schoolId });
    }

    const updatedTeacher = await Teacher.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    )
    .populate("userId", "name username email")
    .populate("schoolId", "name location");

    res.json(updatedTeacher);
  } catch (error: any) {
    console.error("Update teacher error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deleteTeacher = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const teacher = await Teacher.findById(id);
    if (!teacher) {
      res.status(404).json({ message: "Teacher not found" });
      return;
    }

    // Check access permissions (only president and director can delete)
    if (role !== "president" && (role !== "director" || teacher.schoolId.toString() !== userSchoolId)) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    // Check if teacher has groups
    const groupCount = await Group.countDocuments({ teacherId: id });
    if (groupCount > 0) {
      res.status(400).json({ 
        message: "Cannot delete teacher with existing groups. Please reassign groups first." 
      });
      return;
    }

    // Update user's schoolId to undefined
    await User.findByIdAndUpdate(teacher.userId, { $unset: { schoolId: 1 } });

    await Teacher.findByIdAndDelete(id);
    res.json({ message: "Teacher deleted successfully" });
  } catch (error) {
    console.error("Delete teacher error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
