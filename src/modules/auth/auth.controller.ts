import type { Request, Response } from "express";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response) => {
  const user = await authService.signup(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data: user,
  });
};

const login = async (req: Request, res: Response) => {
  const data = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login successful",
    data,
  });
};

export const authController = { signup, login };