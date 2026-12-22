import { Router } from "express";
import { getStock, getStockByProduct } from "../stock/stock.controller";

const router = Router();

router.route("/")
  .get(getStock);

router.route("/:productId")
  .get(getStockByProduct);

export default router;