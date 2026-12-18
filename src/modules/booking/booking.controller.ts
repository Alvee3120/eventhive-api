import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { bookingService } from "./booking.service";

const create = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new AppError(401, "Authentication token is required");

  const booking = await bookingService.create(user.id, req.body);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data: booking,
  });
};

export const bookingController = { create };