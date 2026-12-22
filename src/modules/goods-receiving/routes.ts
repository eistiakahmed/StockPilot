import { Router } from "express";
import { getGrns, createGrn, getGrn } from "../goods-receiving/goods-receiving.controller";

const router = Router();

router.route("/")
  .get(getGrns)
  .post(createGrn);

router.route("/:id")
  .get(getGrn);

export default router;