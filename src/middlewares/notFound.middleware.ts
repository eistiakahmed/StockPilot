import { Request, Response, NextFunction } from "express";

export const notFoundHandler = (req: Request, res: Response, next: NextFunction) => {
  const statusCode = 404;
  const message = ` ${req.originalUrl} not found`;

  return res.status(statusCode).json({
    success: false,
    message: message,
  });
};