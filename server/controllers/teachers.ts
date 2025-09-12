import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { Teacher } from "../models/Teacher";
import { User } from "../models/User";
import { Group } from "../models/Group";
import { Student } from "../models/Student";
import { insertTeacherSchema } from "@shared/schema";

export const getTeachers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { schoolId } = req.query;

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

    const teachers = await Teacher.find(query)
      .populate("userId", "name username email")
      .populate("schoolId", "name location")
      .sort({ createdAt: -1 });

    // Get additional stats for each teacher
    const teachersWithStats = await Promise.all(
      teachers.map(async (teacher) => {
        const groupCount = await Group.countDocuments({ teacherId: teacher._id });
        const studentCount = await Student.countDocuments({ groupId: { $in: await Group.find({ teacherId: teacher._id }).distinct("_id") } });
        
        return {
          ...teacher.toJSON(),
          groupCount,
          studentCount,
        };
      })
    );

    res.json(teachersWithStats);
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

    // Check access permissions
    if (role !== "president" && teacher.schoolId.toString() !== userSchoolId) {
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
  } catch (error) {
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
    if (validatedData.schoolId && validatedData.schoolId !== teacher.schoolId) {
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
  } catch (error) {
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
