import { Router } from "express";
import { getShipments } from "../shipment/shipment.controller";

const router = Router();

router.route("/")
  .get(getShipments);

export default router;