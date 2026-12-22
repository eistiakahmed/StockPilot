import { Request, Response, NextFunction } from "express";
import { ApiError } from "../utils/ApiError";

export const errorHandler = (err: any, req: Request, res: Response, next: NextFunction) => {
  console.error("❌ Error handler caught:", err);

  if (err instanceof ApiError) {
    return res.status(err.statusCode).json({
      success: false,
      message: err.message,
      errors: err.errors,
    });
  }

  // Prisma validation error
  if (err.code === "P2003") {
    return res.status(400).json({
      success: false,
      message: "Cannot delete or update a parent record that is referenced by other records",
    });
  }

  if (err.code === "P2002") {
    return res.status(400).json({
      success: false,
      message: "A record with this unique field already exists",
    });
  }

  if (err.code === "P2014") {
    return res.status(400).json({
      success: false,
      message: "Invalid relation",
    });
  }

  if (err.code === "P2016") {
    return res.status(400).json({
      success: false,
      message: "Database error: Record not found",
    });
  }

  // Default error
  const statusCode = err.statusCode || 500;
  const message = err.message || "Internal Server Error";

  return res.status(statusCode).json({
    success: false,
    message,
    ...(process.env.NODE_ENV === "development" && { stack: err.stack }),
  });
};