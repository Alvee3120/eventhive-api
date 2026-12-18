import type { Request, Response } from "express";
import { AppError } from "../../utils/AppError";
import { parseId } from "../../utils/parseId";
import { eventService } from "./event.service";
import { get } from "node:http";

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
const getOne = async (req: Request, res: Response) => {
  const id = parseId(req.params.id);
  const event = await eventService.getById(id);
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data: event,
  });
};


const update = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new AppError(401, "Authentication token is required");

  const id = parseId(req.params.id);
  const event = await eventService.update(id, user.id, req.body);
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data: event,
  });
};

const remove = async (req: Request, res: Response) => {
  const user = req.user;
  if (!user) throw new AppError(401, "Authentication token is required");

  const id = parseId(req.params.id);
  await eventService.remove(id, user.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
};

export const eventController = { create, list, getOne,update ,remove};
