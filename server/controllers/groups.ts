import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { Group } from "../models/Group";
import { Teacher } from "../models/Teacher";
import { School } from "../models/School";
import { Student } from "../models/Student";
import { insertGroupSchema } from "@shared/schema";

export const getGroups = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId, id: userId } = req.user!;
    const { schoolId, teacherId, search, page = 1, limit = 20 } = req.query;

    let query: any = {};

    // Apply role-based filtering
    if (role === "president") {
      // Presidents can see all groups or filter by school
      if (schoolId) query.schoolId = schoolId;
    } else if (role === "director") {
      // Directors can only see groups from their school
      query.schoolId = userSchoolId;
    } else if (role === "teacher") {
      // Teachers can only see their own groups
      const teacher = await Teacher.findOne({ userId });
      if (!teacher) {
        res.status(403).json({ message: "Teacher profile not found" });
        return;
      }
      query.teacherId = teacher._id.toString();
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    // Add teacher filter if provided (and allowed)
    if (teacherId && (role === "president" || role === "director")) {
      query.teacherId = teacherId;
    }

    // Add search functionality
    if (search) {
      const searchRegex = { $regex: search, $options: "i" };
      
      // Find matching teacher IDs
      const matchingTeacherIds = await Teacher.find()
        .populate({
          path: "userId",
          match: {
            $or: [
              { name: searchRegex },
              { username: searchRegex },
              { email: searchRegex }
            ]
          }
        })
        .then(teachers => teachers.filter(t => t.userId).map(t => t._id.toString()));

      // Find matching school IDs
      const matchingSchoolIds = await School.find({
        name: searchRegex
      }).distinct("_id").then(ids => ids.map(String));

      // Add search condition
      query.$or = [
        { name: searchRegex },
        { teacherId: { $in: matchingTeacherIds } },
        { schoolId: { $in: matchingSchoolIds } }
      ];
    }

    // Get total count for pagination
    const total = await Group.countDocuments(query);
    
    // Get paginated groups
    const skip = (Number(page) - 1) * Number(limit);
    const groups = await Group.find(query)
      .populate({
        path: "teacherId",
        populate: {
          path: "userId",
          select: "name username email"
        }
      })
      .populate("schoolId", "name location")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit))
      .lean();

    // Get student counts for each group
    const groupsWithStats = await Promise.all(
      groups.map(async (group: any) => {
        const studentCount = await Student.countDocuments({ 
          groupId: group._id,
          status: "active"
        });

        return {
          ...group,
          id: group._id.toString(),
          teacherId: {
            ...group.teacherId,
            id: group.teacherId._id.toString(),
            userId: {
              ...group.teacherId.userId,
              id: group.teacherId.userId._id.toString(),
            }
          },
          schoolId: {
            ...group.schoolId,
            id: group.schoolId._id.toString(),
          },
          studentCount,
        };
      })
    );

    res.json({
      groups: groupsWithStats,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error: any) {
    console.error("Get groups error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId, id: userId } = req.user!;

    const group = await Group.findById(id)
      .populate({
        path: "teacherId",
        populate: {
          path: "userId",
          select: "name username email"
        }
      })
      .populate("schoolId", "name location");

    if (!group) {
      res.status(404).json({ message: "Group not found" });
      return;
    }

    // Check access permissions
    if (role === "teacher") {
      const teacher = await Teacher.findOne({ userId });
      if (!teacher || (group.teacherId as any)._id?.toString() !== teacher._id.toString()) {
        res.status(403).json({ message: "Access denied to this group" });
        return;
      }
    } else if (role === "director") {
      if ((group.schoolId as any)._id?.toString() !== userSchoolId) {
        res.status(403).json({ message: "Access denied to this group" });
        return;
      }
    }

    // Get students in the group
    const students = await Student.find({ 
      groupId: id,
      status: "active"
    })
      .populate("schoolId", "name")
      .sort({ firstName: 1, lastName: 1 });

    res.json({
      ...group.toJSON(),
      students: students.map(s => s.toJSON()),
      studentCount: students.length,
    });
  } catch (error: any) {
    console.error("Get group error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;

    // Only presidents, directors, and teachers can create groups
    if (!["president", "director", "teacher"].includes(role)) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const validatedData = insertGroupSchema.parse(req.body);

    // Validate school access
    if (role === "director" && validatedData.schoolId !== userSchoolId) {
      res.status(403).json({ message: "Access denied to this school" });
      return;
    }

    // Validate teacher exists and belongs to the school
    const teacher = await Teacher.findById(validatedData.teacherId)
      .populate("schoolId", "_id");
    
    if (!teacher) {
      res.status(400).json({ message: "Invalid teacher ID" });
      return;
    }

    if ((teacher.schoolId as any)._id.toString() !== validatedData.schoolId) {
      res.status(400).json({ message: "Teacher does not belong to the specified school" });
      return;
    }

    // For teachers, ensure they're creating a group for themselves
    if (role === "teacher") {
      const currentTeacher = await Teacher.findOne({ userId: req.user!.id });
      if (!currentTeacher || currentTeacher._id.toString() !== validatedData.teacherId) {
        res.status(403).json({ message: "Teachers can only create groups for themselves" });
        return;
      }
    }

    const group = new Group(validatedData);
    await group.save();

    const populatedGroup = await Group.findById(group._id)
      .populate({
        path: "teacherId",
        populate: {
          path: "userId",
          select: "name username email"
        }
      })
      .populate("schoolId", "name location");

    res.status(201).json(populatedGroup);
  } catch (error: any) {
    console.error("Create group error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const updateGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId, id: userId } = req.user!;

    const group = await Group.findById(id);
    if (!group) {
      res.status(404).json({ message: "Group not found" });
      return;
    }

    // Check access permissions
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

    const partialSchema = insertGroupSchema.partial();
    const validatedData = partialSchema.parse(req.body);

    // If changing teacher, validate the new teacher
    if (validatedData.teacherId && validatedData.teacherId !== group.teacherId.toString()) {
      const newTeacher = await Teacher.findById(validatedData.teacherId);
      if (!newTeacher) {
        res.status(400).json({ message: "Invalid teacher ID" });
        return;
      }
      
      // Ensure new teacher belongs to the same school
      if (newTeacher.schoolId.toString() !== group.schoolId.toString()) {
        res.status(400).json({ message: "Teacher must belong to the same school" });
        return;
      }
    }

    // Teachers can only modify certain fields
    if (role === "teacher") {
      const allowedFields = ["name", "scheduleDays", "scheduleTimes"];
      const providedFields = Object.keys(validatedData);
      const invalidFields = providedFields.filter(field => !allowedFields.includes(field));
      
      if (invalidFields.length > 0) {
        res.status(403).json({ 
          message: `Teachers can only modify: ${allowedFields.join(", ")}` 
        });
        return;
      }
    }

    Object.assign(group, validatedData);
    await group.save();

    const populatedGroup = await Group.findById(group._id)
      .populate({
        path: "teacherId",
        populate: {
          path: "userId",
          select: "name username email"
        }
      })
      .populate("schoolId", "name location");

    res.json(populatedGroup);
  } catch (error: any) {
    console.error("Update group error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deleteGroup = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId, id: userId } = req.user!;

    const group = await Group.findById(id);
    if (!group) {
      res.status(404).json({ message: "Group not found" });
      return;
    }

    // Check access permissions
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

    // Check if group has active students
    const activeStudents = await Student.countDocuments({ 
      groupId: id,
      status: "active"
    });

    if (activeStudents > 0) {
      res.status(400).json({ 
        message: `Cannot delete group with ${activeStudents} active students. Please reassign students first.` 
      });
      return;
    }

    // Remove group from any inactive students (just clear the groupId)
    await Student.updateMany(
      { groupId: id },
      { $unset: { groupId: "" } }
    );

    await Group.findByIdAndDelete(id);

    res.json({ message: "Group deleted successfully" });
  } catch (error: any) {
    console.error("Delete group error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};