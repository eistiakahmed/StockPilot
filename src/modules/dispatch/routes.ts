import { Router } from "express";
import { getDispatches, createDispatch, getDispatch } from "../dispatch/dispatch.controller";

const router = Router();

router.route("/")
  .get(getDispatches)
  .post(createDispatch);

router.route("/:id")
  .get(getDispatch);

export default router;