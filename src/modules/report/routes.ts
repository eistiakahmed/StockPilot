import { Router } from "express";
import { getLowStockReport, getInventoryReport, getStockMovementsReport, getSupplierSummaryReport } from "../report/report.controller";

const router = Router();

router.route("/low-stock")
  .get(getLowStockReport);

router.route("/inventory")
  .get(getInventoryReport);

router.route("/stock-movements")
  .get(getStockMovementsReport);

router.route("/supplier-summary")
  .get(getSupplierSummaryReport);

export default router;