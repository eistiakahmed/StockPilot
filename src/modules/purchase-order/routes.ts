import { Router } from "express";
import { getPurchaseOrders, createPurchaseOrder, getPurchaseOrder, updatePurchaseOrder, approvePurchaseOrder } from "../purchase-order/purchase-order.controller";

const router = Router();

router.route("/")
  .get(getPurchaseOrders)
  .post(createPurchaseOrder);

router.route("/:id")
  .get(getPurchaseOrder)
  .patch(updatePurchaseOrder);

router.route("/:id/approve")
  .patch(approvePurchaseOrder);

export default router;