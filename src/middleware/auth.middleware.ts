import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import type { JwtPayload } from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

export type Role = "attendee" | "organizer";

// auth() -> any logged-in user
// auth("organizer") -> only organizers
export const auth =
  (...roles: Role[]) =>
  (req: Request, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header) {
      throw new AppError(401, "Authentication token is required");
    }
    const token = header.startsWith("Bearer ")
      ? header.slice(7).trim()
      : header.trim();

    let decoded: string | JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET);
    } catch {
      throw new AppError(401, "Invalid or expired token");
    }

    if (
      typeof decoded === "string" ||
      typeof decoded.id !== "number" ||
      (decoded.role !== "attendee" && decoded.role !== "organizer")
    ) {
      throw new AppError(401, "Invalid or expired token");
    }

    req.user = { id: decoded.id, role: decoded.role };

    if (roles.length > 0 && !roles.includes(decoded.role)) {
      throw new AppError(403, "You do not have permission to perform this action");
    }

    next();
  };