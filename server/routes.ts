import type { Express } from "express";
import { createServer, type Server } from "http";
import { connectDatabase } from "./config/database";
import { seedSurahs } from "./utils/seedSurahs";

// Import controllers
import * as authController from "./controllers/auth";
import * as studentsController from "./controllers/students";
import * as schoolsController from "./controllers/schools";
import * as teachersController from "./controllers/teachers";
import * as groupsController from "./controllers/groups";
import * as usersController from "./controllers/users";
import * as attendanceController from "./controllers/attendance";
import * as paymentsController from "./controllers/payments";
import * as progressController from "./controllers/progress";
import * as dashboardController from "./controllers/dashboard";
import * as reportsController from "./controllers/reports";

// Import middleware
import { authenticateToken } from "./middleware/auth";
import { requireRole, requireSchoolAccess, requireOwnResourceOrRole } from "./middleware/rbac";

// Import object storage
import { ObjectStorageService, ObjectNotFoundError } from "./objectStorage";

export async function registerRoutes(app: Express): Promise<Server> {
  // Connect to MongoDB and seed data
  await connectDatabase();
  await seedSurahs();

  // Auth routes (public)
  app.post("/api/auth/login", authController.login);
  app.post("/api/auth/register", authenticateToken, requireRole(["president", "director"]), authController.register);
  app.get("/api/auth/profile", authenticateToken, authController.getProfile);

  // Dashboard routes
  app.get("/api/dashboard/stats", authenticateToken, dashboardController.getDashboardStats);
  app.get("/api/dashboard/activities", authenticateToken, dashboardController.getRecentActivities);

  // Student routes
  app.get("/api/students", authenticateToken, studentsController.getStudents);
  app.get("/api/students/:id", authenticateToken, studentsController.getStudent);
  app.post("/api/students", authenticateToken, requireRole(["president", "director", "teacher"]), studentsController.createStudent);
  app.put("/api/students/:id", authenticateToken, requireRole(["president", "director", "teacher"]), studentsController.updateStudent);
  app.delete("/api/students/:id", authenticateToken, requireRole(["president"]), studentsController.deleteStudent);
  app.patch("/api/students/:id/status", authenticateToken, requireRole(["president", "director", "teacher"]), studentsController.toggleStudentStatus);

  // School routes
  app.get("/api/schools", authenticateToken, schoolsController.getSchools);
  app.get("/api/schools/:id", authenticateToken, schoolsController.getSchool);
  app.post("/api/schools", authenticateToken, requireRole(["president"]), schoolsController.createSchool);
  app.put("/api/schools/:id", authenticateToken, requireRole(["president", "director"]), schoolsController.updateSchool);
  app.delete("/api/schools/:id", authenticateToken, requireRole(["president"]), schoolsController.deleteSchool);

  // User routes
  app.get("/api/users", authenticateToken, requireRole(["president", "director"]), usersController.getUsers);
  app.put("/api/users/:id", authenticateToken, requireRole(["president", "director"]), usersController.updateUser);
  app.delete("/api/users/:id", authenticateToken, requireRole(["president", "director"]), usersController.deleteUser);

  // Teacher routes
  app.get("/api/teachers", authenticateToken, teachersController.getTeachers);
  app.get("/api/teachers/:id", authenticateToken, teachersController.getTeacher);
  app.post("/api/teachers", authenticateToken, requireRole(["president", "director"]), teachersController.createTeacher);
  app.put("/api/teachers/:id", authenticateToken, requireRole(["president", "director"]), teachersController.updateTeacher);
  app.delete("/api/teachers/:id", authenticateToken, requireRole(["president", "director"]), teachersController.deleteTeacher);

  // Group routes
  app.get("/api/groups", authenticateToken, requireRole(["president", "director", "teacher"]), groupsController.getGroups);
  app.get("/api/groups/:id", authenticateToken, requireRole(["president", "director", "teacher"]), groupsController.getGroup);
  app.post("/api/groups", authenticateToken, requireRole(["president", "director", "teacher"]), groupsController.createGroup);
  app.put("/api/groups/:id", authenticateToken, requireRole(["president", "director", "teacher"]), groupsController.updateGroup);
  app.delete("/api/groups/:id", authenticateToken, requireRole(["president", "director", "teacher"]), groupsController.deleteGroup);

  // Attendance routes
  app.get("/api/attendance", authenticateToken, attendanceController.getAttendance);
  app.post("/api/attendance/mark", authenticateToken, requireRole(["teacher"]), attendanceController.markAttendance);
  app.get("/api/attendance/group/:groupId", authenticateToken, attendanceController.getAttendanceByGroup);
  app.get("/api/attendance/stats", authenticateToken, attendanceController.getAttendanceStats);

  // Payment routes
  app.get("/api/payments", authenticateToken, paymentsController.getPayments);
  app.get("/api/payments/stats", authenticateToken, paymentsController.getPaymentStats);
  app.get("/api/payments/:id", authenticateToken, paymentsController.getPayment);
  app.post("/api/payments", authenticateToken, requireRole(["president", "director", "teacher"]), paymentsController.createPayment);
  app.put("/api/payments/:id", authenticateToken, requireRole(["president", "director", "teacher"]), paymentsController.updatePayment);
  app.delete("/api/payments/:id", authenticateToken, requireRole(["president"]), paymentsController.deletePayment);

  // Progress routes
  app.get("/api/progress", authenticateToken, progressController.getProgress);
  app.get("/api/progress/student/:studentId", authenticateToken, progressController.getStudentProgress);
  app.post("/api/progress", authenticateToken, requireRole(["teacher"]), progressController.createProgressLog);
  app.put("/api/progress/:id", authenticateToken, requireRole(["teacher"]), progressController.updateProgressLog);
  app.delete("/api/progress/:id", authenticateToken, requireRole(["president", "teacher"]), progressController.deleteProgressLog);
  app.get("/api/progress/stats", authenticateToken, progressController.getProgressStats);
  app.get("/api/surahs", authenticateToken, progressController.getSurahs);

  // Reports routes
  app.get("/api/reports/schools", authenticateToken, reportsController.getSchoolReports);
  app.get("/api/reports/students", authenticateToken, reportsController.getStudentProgressReport);
  app.get("/api/reports/financial", authenticateToken, reportsController.getFinancialReport);
  app.get("/api/reports/attendance", authenticateToken, reportsController.getAttendanceReport);

  // Object storage routes for file uploads
  app.get("/objects/:objectPath(*)", authenticateToken, async (req, res) => {
    const userId = (req as any).user?.id;
    const objectStorageService = new ObjectStorageService();
    
    try {
      const objectFile = await objectStorageService.getObjectEntityFile(req.path);
      const canAccess = await objectStorageService.canAccessObjectEntity({
        objectFile,
        userId: userId,
      });
      
      if (!canAccess) {
        return res.sendStatus(401);
      }
      
      objectStorageService.downloadObject(objectFile, res);
    } catch (error) {
      console.error("Error checking object access:", error);
      if (error instanceof ObjectNotFoundError) {
        return res.sendStatus(404);
      }
      return res.sendStatus(500);
    }
  });

  app.post("/api/objects/upload", authenticateToken, async (req, res) => {
    const objectStorageService = new ObjectStorageService();
    const uploadURL = await objectStorageService.getObjectEntityUploadURL();
    res.json({ uploadURL });
  });

  app.put("/api/student-files", authenticateToken, async (req, res) => {
    if (!req.body.fileURL) {
      return res.status(400).json({ error: "fileURL is required" });
    }

    const userId = (req as any).user?.id;

    try {
      const objectStorageService = new ObjectStorageService();
      const objectPath = await objectStorageService.trySetObjectEntityAclPolicy(
        req.body.fileURL,
        {
          owner: userId,
          visibility: "private", // Student files are private
        }
      );

      res.status(200).json({ objectPath });
    } catch (error) {
      console.error("Error setting student file:", error);
      res.status(500).json({ error: "Internal server error" });
    }
  });

  // Serve public objects from object storage
  app.get("/public-objects/:filePath(*)", async (req, res) => {
    const filePath = req.params.filePath;
    const objectStorageService = new ObjectStorageService();
    
    try {
      const file = await objectStorageService.searchPublicObject(filePath);
      if (!file) {
        return res.status(404).json({ error: "File not found" });
      }
      objectStorageService.downloadObject(file, res);
    } catch (error) {
      console.error("Error searching for public object:", error);
      return res.status(500).json({ error: "Internal server error" });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
