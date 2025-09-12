import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "./auth";
import type { UserRole } from "@shared/schema";

export const requireRole = (allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    if (!allowedRoles.includes(req.user.role as UserRole)) {
      res.status(403).json({ message: "Insufficient permissions" });
      return;
    }

    next();
  };
};

export const requireSchoolAccess = () => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const { role, schoolId } = req.user;
    const targetSchoolId = req.params.schoolId || req.body.schoolId;

    // President has access to all schools
    if (role === "president") {
      next();
      return;
    }

    // Director and Teacher must belong to the target school
    if ((role === "director" || role === "teacher") && schoolId === targetSchoolId) {
      next();
      return;
    }

    res.status(403).json({ message: "Access denied to this school" });
  };
};

export const requireOwnResourceOrRole = (allowedRoles: UserRole[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ message: "Authentication required" });
      return;
    }

    const { role } = req.user;
    const targetUserId = req.params.userId || req.params.studentId;

    // Check if user has allowed role
    if (allowedRoles.includes(role as UserRole)) {
      next();
      return;
    }

    // Check if user is accessing their own resource
    if (req.user.id === targetUserId) {
      next();
      return;
    }

    res.status(403).json({ message: "Access denied" });
  };
};
