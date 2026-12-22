import jwt from "jsonwebtoken";

export const signToken = (userId: string, role: string) => {
  return jwt.sign({ userId, role }, process.env.JWT_SECRET!, {
    expiresIn: process.env.JWT_EXPIRES_IN || "1d",
  });
};

export const verifyToken = (token: string): { userId: string; role: string } => {
  return jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; role: string };
};