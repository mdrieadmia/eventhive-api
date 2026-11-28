import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth.middleware";

const router = Router()

router.post('/', auth('attendee'), eventController.createEvent)

export const eventRoute = router;