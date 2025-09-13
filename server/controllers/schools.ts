import type { Response } from "express";
import type { AuthenticatedRequest } from "../middleware/auth";
import { School } from "../models/School";
import { User } from "../models/User";
import { Student } from "../models/Student";
import { Teacher } from "../models/Teacher";
import { insertSchoolSchema } from "@shared/schema";

export const getSchools = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role, schoolId: userSchoolId } = req.user!;

    let query = {};
    
    // Directors and teachers can only see their own school
    if (role === "director" || role === "teacher") {
      query = { _id: userSchoolId };
    }

    const schools = await School.find(query)
      .populate("directorId", "name username")
      .sort({ createdAt: -1 });

    // Get additional stats for each school
    const schoolsWithStats = await Promise.all(
      schools.map(async (school) => {
        const studentCount = await Student.countDocuments({ 
          schoolId: school._id, 
          status: "active" 
        });
        const teacherCount = await Teacher.countDocuments({ schoolId: school._id });
        
        return {
          ...school.toJSON(),
          studentCount,
          teacherCount,
        };
      })
    );

    res.json(schoolsWithStats);
  } catch (error) {
    console.error("Get schools error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const getSchool = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    // Check access permissions
    if (role !== "president" && id !== userSchoolId) {
      res.status(403).json({ message: "Access denied to this school" });
      return;
    }

    const school = await School.findById(id).populate("directorId", "name username email");
    
    if (!school) {
      res.status(404).json({ message: "School not found" });
      return;
    }

    // Get additional stats
    const [studentCount, teacherCount, activeStudents, inactiveStudents] = await Promise.all([
      Student.countDocuments({ schoolId: id }),
      Teacher.countDocuments({ schoolId: id }),
      Student.countDocuments({ schoolId: id, status: "active" }),
      Student.countDocuments({ schoolId: id, status: "inactive" }),
    ]);

    res.json({
      ...school.toJSON(),
      studentCount,
      teacherCount,
      activeStudents,
      inactiveStudents,
    });
  } catch (error) {
    console.error("Get school error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const createSchool = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role } = req.user!;

    // Only presidents can create schools
    if (role !== "president") {
      res.status(403).json({ message: "Only presidents can create schools" });
      return;
    }

    // Defensive sanitization: remove empty directorId before validation
    if (req.body.directorId === "" || req.body.directorId == null) {
      delete req.body.directorId;
    }
    
    const validatedData = insertSchoolSchema.parse(req.body);

    // Validate director exists and has director role (if provided)
    if (validatedData.directorId) {
      const director = await User.findById(validatedData.directorId);
      if (!director) {
        res.status(400).json({ message: "Invalid director ID" });
        return;
      }

      if (director.role !== "director") {
        res.status(400).json({ message: "User must have director role" });
        return;
      }

      // Check if director is already assigned to another school
      const existingSchool = await School.findOne({ directorId: validatedData.directorId });
      if (existingSchool) {
        res.status(400).json({ message: "Director is already assigned to another school" });
        return;
      }
    }

    const school = new School(validatedData);
    await school.save();

    // Update director's schoolId (if director was assigned)
    if (validatedData.directorId) {
      await User.findByIdAndUpdate(validatedData.directorId, { schoolId: school._id.toString() });
    }

    const populatedSchool = await School.findById(school._id)
      .populate("directorId", "name username email");

    res.status(201).json(populatedSchool);
  } catch (error) {
    console.error("Create school error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const updateSchool = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role, schoolId: userSchoolId } = req.user!;

    // Presidents can edit any school, directors can only edit their own
    if (role !== "president" && (role !== "director" || id !== userSchoolId)) {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const school = await School.findById(id);
    if (!school) {
      res.status(404).json({ message: "School not found" });
      return;
    }

    // Validate update data
    const partialSchema = insertSchoolSchema.partial();
    const validatedData = partialSchema.parse(req.body);

    // If changing director, validate new director
    if (validatedData.directorId && validatedData.directorId !== school.directorId) {
      const director = await User.findById(validatedData.directorId);
      if (!director || director.role !== "director") {
        res.status(400).json({ message: "Invalid director ID or user is not a director" });
        return;
      }

      // Check if new director is already assigned to another school
      const existingSchool = await School.findOne({ 
        directorId: validatedData.directorId,
        _id: { $ne: id }
      });
      if (existingSchool) {
        res.status(400).json({ message: "Director is already assigned to another school" });
        return;
      }

      // Update old director's schoolId to undefined
      await User.findByIdAndUpdate(school.directorId, { $unset: { schoolId: 1 } });
      
      // Update new director's schoolId
      await User.findByIdAndUpdate(validatedData.directorId, { schoolId: id });
    }

    const updatedSchool = await School.findByIdAndUpdate(
      id,
      validatedData,
      { new: true, runValidators: true }
    ).populate("directorId", "name username email");

    res.json(updatedSchool);
  } catch (error) {
    console.error("Update school error:", error);
    if (error.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deleteSchool = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role } = req.user!;

    // Only presidents can delete schools
    if (role !== "president") {
      res.status(403).json({ message: "Only presidents can delete schools" });
      return;
    }

    const school = await School.findById(id);
    if (!school) {
      res.status(404).json({ message: "School not found" });
      return;
    }

    // Check if school has students or teachers
    const [studentCount, teacherCount] = await Promise.all([
      Student.countDocuments({ schoolId: id }),
      Teacher.countDocuments({ schoolId: id }),
    ]);

    if (studentCount > 0 || teacherCount > 0) {
      res.status(400).json({ 
        message: "Cannot delete school with existing students or teachers" 
      });
      return;
    }

    // Update director's schoolId to undefined
    await User.findByIdAndUpdate(school.directorId, { $unset: { schoolId: 1 } });

    await School.findByIdAndDelete(id);
    res.json({ message: "School deleted successfully" });
  } catch (error) {
    console.error("Delete school error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
