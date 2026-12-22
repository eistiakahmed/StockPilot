import { Router } from "express";
import { getUsers, createUser, getUser, updateUser, updateUserStatus } from "../user/user.controller";

const router = Router();

router.route("/")
  .get(getUsers)
  .post(createUser);

router.route("/:id")
  .get(getUser)
  .patch(updateUser);

router.route("/:id/status")
  .patch(updateUserStatus);

export default router;