import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { Student } from "../models/Student";
import { School } from "../models/School";
import { insertStudentSchema } from "@shared/schema";

export const getStudents = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const { status, schoolId, page = 1, limit = 20, search } = req.query;

    // Build query based on user role
    let query: any = {};

    if (role === "president") {
      // Presidents can see all students
      if (schoolId) query.schoolId = schoolId;
    } else if (role === "director" || role === "teacher") {
      // Directors and teachers can only see students from their school
      query.schoolId = userSchoolId;
    } else {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    if (status) query.status = status;

    // Add search functionality
    if (search) {
      query.$or = [
        { firstName: { $regex: search, $options: "i" } },
        { lastName: { $regex: search, $options: "i" } },
        { fatherName: { $regex: search, $options: "i" } },
        { studentId: { $regex: search, $options: "i" } },
      ];
    }

    const skip = (Number(page) - 1) * Number(limit);
    const students = await Student.find(query)
      .populate("schoolId", "name")
      .populate("groupId", "name")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit));

    const total = await Student.countDocuments(query);

    res.json({
      students,
      total,
      page: Number(page),
      totalPages: Math.ceil(total / Number(limit)),
    });
  } catch (error) {
    console.error("Get students error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getStudent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const student = await Student.findById(id)
      .populate("schoolId", "name location")
      .populate("groupId", "name");

    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }

    // Check access permissions
    if (role !== "president" && student.schoolId.toString() !== userSchoolId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    res.json(student);
  } catch (error) {
    console.error("Get student error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createStudent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;
    const validatedData = insertStudentSchema.parse(req.body);

    // Check school access
    if (role !== "president" && validatedData.schoolId !== userSchoolId) {
      res.status(403).json({ message: "Access denied to this school" });
      return;
    }

    // Validate school exists
    const school = await School.findById(validatedData.schoolId);
    if (!school) {
      res.status(400).json({ message: "Invalid school ID" });
      return;
    }

    // Check if national ID is unique
    const existingStudent = await Student.findOne({ nationalId: validatedData.nationalId });
    if (existingStudent) {
      res.status(400).json({ message: "A student with this National ID already exists" });
      return;
    }

    const student = new Student(validatedData);
    await student.save();
    
    const populatedStudent = await Student.findById(student._id)
      .populate("schoolId", "name location")
      .populate("groupId", "name");

    res.status(201).json(populatedStudent);
  } catch (error) {
    console.error("Create student error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const updateStudent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;
    
    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }

    // Check access permissions
    if (role !== "president" && student.schoolId.toString() !== userSchoolId) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const updateData = { ...req.body };
    delete updateData.studentId; // Don't allow updating auto-generated student ID
    
    // Validate update data (partial schema)
    const partialSchema = insertStudentSchema.partial();
    const validatedData = partialSchema.parse(updateData);

    // Check if changing national ID to existing one
    if (validatedData.nationalId && validatedData.nationalId !== student.nationalId) {
      const existingStudent = await Student.findOne({ 
        nationalId: validatedData.nationalId,
        _id: { $ne: id }
      });
      if (existingStudent) {
        res.status(400).json({ message: "A student with this National ID already exists" });
        return;
      }
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    )
    .populate("schoolId", "name location")
    .populate("groupId", "name");

    res.json(updatedStudent);
  } catch (error) {
    console.error("Update student error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deleteStudent = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }

    // Check access permissions (only president can delete)
    if (role !== "president") {
      res.status(403).json({ message: "Only presidents can delete students" });
      return;
    }

    await Student.findByIdAndDelete(id);
    res.json({ message: "Student deleted successfully" });
  } catch (error) {
    console.error("Delete student error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const toggleStudentStatus = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    const student = await Student.findById(id);
    if (!student) {
      res.status(404).json({ message: "Student not found" });
      return;
    }

    // Check access permissions - only president and director can toggle status
    if (role === "president") {
      // President can access all students
    } else if (role === "director" && student.schoolId.toString() === userSchoolId) {
      // Director can only access students in their school
    } else {
      res.status(403).json({ message: "Access denied - only presidents and directors can manage student status" });
      return;
    }

    const newStatus = student.status === "active" ? "inactive" : "active";
    const updateData: any = { status: newStatus };
    
    if (newStatus === "inactive") {
      updateData.inactiveDate = new Date().toISOString();
    } else {
      updateData.inactiveDate = undefined;
    }

    const updatedStudent = await Student.findByIdAndUpdate(
      id,
      updateData,
      { new: true }
    )
    .populate("schoolId", "name location")
    .populate("groupId", "name");

    res.json(updatedStudent);
  } catch (error) {
    console.error("Toggle student status error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
