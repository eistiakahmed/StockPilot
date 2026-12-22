import { Router } from "express";
import { getForecast, getSupplierScores } from "../ai/ai.controller";

const router = Router();

router.route("/forecast")
  .get(getForecast);

router.route("/supplier-scores")
  .get(getSupplierScores);

export default router;