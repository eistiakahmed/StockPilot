import { Router } from "express";
import { getTransfers, createTransfer, getTransfer, updateTransferStatus } from "../stock-transfer/stock-transfer.controller";

const router = Router();

router.route("/")
  .get(getTransfers)
  .post(createTransfer);

router.route("/:id/status")
  .patch(updateTransferStatus);

export default router;