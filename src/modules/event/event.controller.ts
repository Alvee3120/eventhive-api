import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { parseId } from "../../utils/parseId";
import { eventService } from "./event.service";

const create = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new AppError(401, "Authentication token is required");

  const event = await eventService.create(user.id, req.body);
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data: event,
  });
};

const list = async (req: Request, res: Response) => {
  const raw = req.query.search;
  const search = typeof raw === "string" ? raw.trim() : undefined;

  const events = await eventService.list(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data: events,
  });
};

export const eventController = { create, list };
