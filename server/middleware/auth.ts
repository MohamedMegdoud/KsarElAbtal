import jwt from "jsonwebtoken";
import type { Request, Response, NextFunction } from "express";
import { User } from "../models/User";

const JWT_SECRET = process.env.JWT_SECRET || "fallback-secret-key";

export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    username: string;
    role: string;
    name: string;
    schoolId?: string;
  };
}

export const authenticateToken = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1];

  if (!token) {
    res.status(401).json({ message: "Access token required" });
    return;
  }

  try {
    const decoded = jwt.verify(token, JWT_SECRET) as any;
    const user = await User.findById(decoded.userId).lean();
    
    if (!user) {
      res.status(401).json({ message: "Invalid token" });
      return;
    }

    req.user = {
      id: user._id.toString(),
      username: user.username,
      role: user.role,
      name: user.name,
      schoolId: user.schoolId,
    };
    
    next();
  } catch (error) {
    res.status(401).json({ message: "Invalid token" });
  }
};

export const generateToken = (userId: string): string => {
  return jwt.sign({ userId }, JWT_SECRET, { expiresIn: "24h" });
};
