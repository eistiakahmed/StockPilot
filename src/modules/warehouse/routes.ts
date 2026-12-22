import { Router } from "express";
import { getWarehouses, createWarehouse, getWarehouse, updateWarehouse } from "../warehouse/warehouse.controller";

const router = Router();

router.route("/")
  .get(getWarehouses)
  .post(createWarehouse);

router.route("/:id")
  .get(getWarehouse)
  .patch(updateWarehouse);

export default router;