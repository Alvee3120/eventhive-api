import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { bookingService } from "./booking.service";
import { parseId } from "../../utils/parseId";
import { ca } from "zod/locales";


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

const list = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new AppError(401, "Authentication token is required");

  const bookings = await bookingService.listForUser(user.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data: bookings,
  });
};


const cancel = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new AppError(401, "Authentication token is required");

  const id = parseId(req.params.id);
  const booking = await bookingService.cancel(id, user.id);
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data: booking,
  });
};

export const bookingController = { create , list,cancel};