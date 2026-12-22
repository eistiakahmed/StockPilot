import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/database";

export const validateObjectId = (id: string) => {
  const objectIdRegex = /^[0-9a-fA-F]{24}$/;
  return objectIdRegex.test(id);
};

export const validateIdParam = (req: Request, res: Response, next: NextFunction, id: string) => {
  if (!validateObjectId(id)) {
    return res.status(400).json({
      success: false,
      message: "Invalid ID format",
    });
  }
  next();
};