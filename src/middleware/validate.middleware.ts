import type { NextFunction, Request, Response } from "express";
import type { ZodType } from "zod";

export const validate =
  (schema: ZodType) => (req: Request, res: Response, next: NextFunction) => {
    // parse() throws a ZodError if the body is invalid.
    // Express 5 forwards that error to errorHandler, which sends a 400.
    req.body = schema.parse(req.body);
    next();
  };