import mongoose from "mongoose";
import dotenv from "dotenv";

dotenv.config();

export default async function connectDB() {
  let uri = process.env.MONGODB_URI;
  mongoose.set("strictQuery", true);

  if (!uri) {
    // Fallback to in-memory MongoDB for local testing
    try {
      const { MongoMemoryServer } = await import("mongodb-memory-server");
      const mongod = await MongoMemoryServer.create();
      uri = mongod.getUri();
      console.warn("Using in-memory MongoDB for testing");
    } catch (e) {
      throw new Error(
        "MONGODB_URI is not set and mongodb-memory-server failed to start",
      );
    }
  }

  await mongoose.connect(uri, {
    autoIndex: true,
  });
}
