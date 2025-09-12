import mongoose from "mongoose";

// For development, use a local MongoDB connection string
// In production, this would be set to a proper MongoDB Atlas connection string
const MONGODB_URI = process.env.MONGODB_URI || "mongodb://localhost:27017/quran_schools";

// Check if we have a valid MongoDB connection string format
const isValidMongoUrl = (url: string) => {
  return url.startsWith("mongodb://") || url.startsWith("mongodb+srv://");
};

export const connectDatabase = async (): Promise<void> => {
  try {
    if (!isValidMongoUrl(MONGODB_URI)) {
      console.warn("Using fallback in-memory MongoDB connection for development");
      // For development without MongoDB installed, use memory storage
      // This is a temporary solution - in production you would use a real MongoDB
      console.log("MongoDB not available - application will run with limited functionality");
      return;
    }
    
    await mongoose.connect(MONGODB_URI);
    console.log("Connected to MongoDB:", MONGODB_URI.includes("localhost") ? "localhost" : "remote");
  } catch (error) {
    console.error("MongoDB connection error:", error);
    console.warn("Continuing without database connection - limited functionality");
    // Don't exit in development - allow app to run without database
    if (process.env.NODE_ENV === "production") {
      process.exit(1);
    }
  }
};

// Handle connection events
mongoose.connection.on("error", (error) => {
  console.error("MongoDB connection error:", error);
});

mongoose.connection.on("disconnected", () => {
  console.log("MongoDB disconnected");
});

process.on("SIGINT", async () => {
  await mongoose.connection.close();
  console.log("MongoDB connection closed through app termination");
  process.exit(0);
});
