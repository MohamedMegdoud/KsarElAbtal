// This file is kept for compatibility but all data operations now use MongoDB models
import type { User, InsertUser } from "@shared/schema";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
}

// MongoDB-based storage implementation
export class MongoStorage implements IStorage {
  async getUser(id: string): Promise<User | undefined> {
    // This is now handled by MongoDB models directly in controllers
    throw new Error("Use MongoDB models directly in controllers");
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    // This is now handled by MongoDB models directly in controllers
    throw new Error("Use MongoDB models directly in controllers");
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    // This is now handled by MongoDB models directly in controllers
    throw new Error("Use MongoDB models directly in controllers");
  }
}

// Note: This storage interface is deprecated in favor of direct MongoDB model usage
export const storage = new MongoStorage();
