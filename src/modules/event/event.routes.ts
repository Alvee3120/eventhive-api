import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import { createEventSchema } from "./event.validation";

const router = Router();

router.get("/", eventController.list);
router.get("/:id", eventController.getOne);
router.post(
  "/",
  auth("organizer"),
  validate(createEventSchema),
  eventController.create
);

export const eventRoutes = router;