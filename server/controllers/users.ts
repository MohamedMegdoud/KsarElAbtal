import { Response } from "express";
import { User } from "../models/User";
import { Teacher } from "../models/Teacher";
import { AuthenticatedRequest } from "../middleware/auth";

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

    // For directors, only show users from their school (for teacher role)
    if (userRole === "director" && role === "teacher") {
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