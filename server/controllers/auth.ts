import type { Request, Response } from "express";
import { User } from "../models/User";
import { Teacher } from "../models/Teacher";
import { School } from "../models/School";
import { generateToken } from "../middleware/auth";
import { insertUserSchema } from "@shared/schema";

export const login = async (req: Request, res: Response): Promise<void> => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      res.status(400).json({ message: "Username and password are required" });
      return;
    }

    const user = await User.findOne({ username });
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

export const register = async (req: Request, res: Response): Promise<void> => {
  try {
    const validatedData = insertUserSchema.parse(req.body);

    // Check if username already exists
    const existingUser = await User.findOne({ username: validatedData.username });
    if (existingUser) {
      res.status(400).json({ message: "Username already exists" });
      return;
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
  } catch (error) {
    console.error("Registration error:", error);
    if (error.name === "ZodError") {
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
