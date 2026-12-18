import { Router } from "express";
import { auth } from "../../middleware/auth.middleware";
import { validate } from "../../middleware/validate.middleware";
import { eventController } from "./event.controller";
import { createEventSchema ,updateEventSchema} from "./event.validation";

const router = Router();

router.get("/", eventController.list);
router.get("/:id", eventController.getOne);

router.post(
  "/",
  auth("organizer"),
  validate(createEventSchema),
  eventController.create
);
router.patch(
  "/:id",
  auth(),
  validate(updateEventSchema),
  eventController.update
);
router.delete("/:id", auth(), eventController.remove);
export const eventRoutes = router;