import mongoose from "mongoose";
import { Request, Response, NextFunction } from "express";
import logger from "./logger";
import ApiError from "../errors/apiError";

const MONGODB_URI = process.env.MONGODB_URI || "";

// One shared connection attempt per instance. A failed attempt is NOT
// fatal: on serverless, killing the process only forces the next
// request to pay a full cold start, and the usual cause (a slow or
// briefly unreachable Atlas) clears on its own. The next request simply
// tries again.
let connecting: Promise<void> | null = null;

export const connectDb = (): Promise<void> => {
  if (mongoose.connection.readyState === 1) return Promise.resolve();
  if (!connecting) {
    connecting = mongoose
      .connect(MONGODB_URI, {
        // many small instances share one Atlas cluster: keep each pool small
        maxPoolSize: 5,
        serverSelectionTimeoutMS: 8000,
      })
      .then(() => {
        logger.info("Connected to MongoDB");
      })
      .catch((error: Error) => {
        connecting = null; // let the next request retry
        logger.error("ERROR connecting to MongoDB", {
          message: error.message,
        });
        throw error;
      });
  }
  return connecting;
};

// Runs before the routes: waits for the shared connection, or answers
// 503 so the client can retry, instead of hanging on buffered queries.
export const ensureDb = async (
  _req: Request,
  _res: Response,
  next: NextFunction,
) => {
  try {
    await connectDb();
    next();
  } catch {
    next(new ApiError(503, "The server is waking up. Please try again."));
  }
};

mongoose.connection.on("disconnected", () => {
  connecting = null;
  logger.warn("MongoDB disconnected");
});
mongoose.connection.on("error", (error) => {
  logger.error("MongoDB connection error", { message: error.message });
});
