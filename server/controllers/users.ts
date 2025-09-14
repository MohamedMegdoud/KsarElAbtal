import { Response } from "express";
import { User } from "../models/User";
import { Teacher } from "../models/Teacher";
import { School } from "../models/School";
import { AuthenticatedRequest } from "../middleware/auth";
import { insertUserSchema } from "@shared/schema";

export const getUsers = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { role } = req.query;
    const { role: userRole, schoolId: userSchoolId } = req.user!;

    // Only presidents and directors can access user data
    if (userRole !== "president" && userRole !== "director") {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    let query: any = {};

    // Filter by role if specified
    if (role) {
      query.role = role;
    }

    // For directors, ALWAYS scope to their school regardless of role filter
    if (userRole === "director") {
      query.schoolId = userSchoolId;
    }

    // Get users matching the criteria
    const users = await User.find(query)
      .select("_id name username email role schoolId")
      .lean();

    // If filtering for teachers, exclude users who are already assigned as teachers
    if (role === "teacher") {
      const existingTeacherUserIds = await Teacher.distinct("userId");
      const existingTeacherUserIdStrings = existingTeacherUserIds.map(String);
      
      const availableUsers = users.filter(user => 
        !existingTeacherUserIdStrings.includes(user._id.toString())
      );

      const usersWithId = availableUsers.map(user => ({
        ...user,
        id: user._id.toString(),
      }));

      res.json(usersWithId);
      return;
    }

    // Transform users to include id field
    const usersWithId = users.map(user => ({
      ...user,
      id: user._id.toString(),
    }));

    res.json(usersWithId);
  } catch (error) {
    console.error("Get users error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const updateUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role: userRole, schoolId: userSchoolId } = req.user!;

    // Only presidents and directors can update users
    if (userRole !== "president" && userRole !== "director") {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const updateData = insertUserSchema.partial().parse(req.body);

    // Check if user exists
    const existingUser = await User.findById(id);
    if (!existingUser) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Directors can only update users from their school
    if (userRole === "director" && existingUser.schoolId !== userSchoolId) {
      res.status(403).json({ message: "You can only update users from your school" });
      return;
    }

    // Role-based update restrictions
    if (userRole === "director") {
      // Directors cannot update president users
      if (existingUser.role === "president") {
        res.status(403).json({ message: "Directors cannot update president accounts" });
        return;
      }
      
      // Directors cannot elevate users to president or director roles
      if (updateData.role && (updateData.role === "president" || updateData.role === "director")) {
        res.status(403).json({ message: "Directors cannot elevate users to president or director roles" });
        return;
      }
      
      // Directors can only assign users to their own school
      if (updateData.schoolId && updateData.schoolId !== userSchoolId) {
        res.status(403).json({ message: "Directors can only assign users to their own school" });
        return;
      }
    }
    
    // Presidents cannot create additional presidents
    if (updateData.role === "president" && existingUser.role !== "president") {
      res.status(403).json({ message: "Cannot elevate users to president role" });
      return;
    }

    // Check for duplicate username or email (excluding current user)
    if (updateData.username || updateData.email) {
      const duplicateQuery: any = {
        _id: { $ne: id },
        $or: []
      };
      
      if (updateData.username) {
        duplicateQuery.$or.push({ username: updateData.username });
      }
      if (updateData.email) {
        duplicateQuery.$or.push({ email: updateData.email.toLowerCase() });
      }

      const duplicate = await User.findOne(duplicateQuery);
      if (duplicate) {
        res.status(400).json({ message: "Username or email already exists" });
        return;
      }
    }

    // Comprehensive school ID validation for role updates
    const finalRole = updateData.role || existingUser.role;
    if (finalRole === "director" || finalRole === "teacher") {
      const finalSchoolId = updateData.schoolId !== undefined ? updateData.schoolId : existingUser.schoolId;
      
      // School ID is required for these roles
      if (!finalSchoolId) {
        res.status(400).json({ message: "School ID is required for directors and teachers" });
        return;
      }

      // Validate school exists and is accessible
      const school = await School.findById(finalSchoolId);
      if (!school) {
        res.status(400).json({ message: "Invalid or inaccessible school ID" });
        return;
      }
    }
    
    // Ensure president and student roles don't have school assignments
    if ((finalRole === "president" || finalRole === "student") && 
        (updateData.schoolId !== undefined && updateData.schoolId !== null)) {
      res.status(400).json({ message: "School ID should not be provided for president or student roles" });
      return;
    }
    
    // Clear school ID if role is being changed to president or student
    if (updateData.role && (updateData.role === "president" || updateData.role === "student")) {
      updateData.schoolId = null;
    }

    // Update user using save() to trigger pre-save hooks (for password hashing)
    const userToUpdate = await User.findById(id);
    if (!userToUpdate) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Apply updates to the document
    Object.assign(userToUpdate, updateData);
    
    // Save the document (this triggers pre-save hooks for password hashing)
    const updatedUser = await userToUpdate.save();

    res.json(updatedUser.toJSON());
  } catch (error: any) {
    console.error("Update user error:", error);
    if (error?.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const deleteUser = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    const { role: userRole, schoolId: userSchoolId } = req.user!;

    // Only presidents and directors can delete users
    if (userRole !== "president" && userRole !== "director") {
      res.status(403).json({ message: "Access denied" });
      return;
    }

    const user = await User.findById(id);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    // Cannot delete president users
    if (user.role === "president") {
      res.status(403).json({ message: "Cannot delete president users" });
      return;
    }

    // Directors can only delete users from their school
    if (userRole === "director" && user.schoolId !== userSchoolId) {
      res.status(403).json({ message: "You can only delete users from your school" });
      return;
    }

    // Delete associated teacher record if exists
    if (user.role === "teacher") {
      await Teacher.deleteOne({ userId: id });
    }

    // Delete user
    await User.findByIdAndDelete(id);

    res.json({ message: "User deleted successfully" });
  } catch (error) {
    console.error("Delete user error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};