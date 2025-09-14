import type { Request, Response } from "express";
import { User } from "../models/User";
import { Teacher } from "../models/Teacher";
import { School } from "../models/School";
import { generateToken } from "../middleware/auth";
import { insertUserSchema, loginSchema } from "@shared/schema";
import type { AuthenticatedRequest } from "../middleware/auth";

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { identifier, password } = loginSchema.parse(req.body);

    // Try to find user by email or username
    const user = await User.findOne({
      $or: [
        { email: identifier.toLowerCase() },
        { username: identifier }
      ]
    });
    
    if (!user || !(await user.comparePassword(password))) {
      res.status(401).json({ message: "Invalid credentials" });
      return;
    }

    const token = generateToken(user._id.toString());

    // Get additional info based on role
    let additionalInfo = {};
    if (user.role === "teacher") {
      const teacher = await Teacher.findOne({ userId: user._id }).populate("schoolId");
      additionalInfo = { teacher };
    }

    res.json({
      token,
      user: user.toJSON(),
      ...additionalInfo,
    });
  } catch (error) {
    console.error("Login error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};

export const register = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
  try {
    // Only presidents and directors can create users
    const { user: currentUser } = req;
    if (!currentUser || (currentUser.role !== "president" && currentUser.role !== "director")) {
      res.status(403).json({ message: "Access denied. Only presidents and directors can create users." });
      return;
    }

    const validatedData = insertUserSchema.parse(req.body);

    // Check if username or email already exists
    const existingUser = await User.findOne({
      $or: [
        { username: validatedData.username },
        { email: validatedData.email.toLowerCase() }
      ]
    });
    if (existingUser) {
      res.status(400).json({ message: "Username or email already exists" });
      return;
    }

    // Directors can only create users for their own school
    if (currentUser.role === "director" && validatedData.role === "teacher") {
      if (validatedData.schoolId !== currentUser.schoolId) {
        res.status(403).json({ message: "Directors can only create teachers for their own school" });
        return;
      }
    }

    // Validate school exists if role requires it
    if (validatedData.role === "director" || validatedData.role === "teacher") {
      if (!validatedData.schoolId) {
        res.status(400).json({ message: "School ID is required for directors and teachers" });
        return;
      }

      const school = await School.findById(validatedData.schoolId);
      if (!school) {
        res.status(400).json({ message: "Invalid school ID" });
        return;
      }
    }

    const user = new User(validatedData);
    await user.save();

    // Create teacher record if user is a teacher
    if (validatedData.role === "teacher" && validatedData.schoolId) {
      const teacher = new Teacher({
        userId: user._id.toString(),
        schoolId: validatedData.schoolId,
      });
      await teacher.save();
    }

    const token = generateToken(user._id.toString());

    res.status(201).json({
      token,
      user: user.toJSON(),
    });
  } catch (error: any) {
    console.error("Registration error:", error);
    if (error?.name === "ZodError") {
      res.status(400).json({ message: "Validation error", errors: error.errors });
    } else {
      res.status(500).json({ message: "Internal server error" });
    }
  }
};

export const getProfile = async (req: Request, res: Response): Promise<void> => {
  try {
    const user = await User.findById((req as any).user.id);
    if (!user) {
      res.status(404).json({ message: "User not found" });
      return;
    }

    res.json(user.toJSON());
  } catch (error) {
    console.error("Get profile error:", error);
    res.status(500).json({ message: "Internal server error" });
  }
};
