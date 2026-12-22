import { Router } from "express";
import { getSuppliers, createSupplier, getSupplier, updateSupplier, deleteSupplier } from "../supplier/supplier.controller";

const router = Router();

router.route("/")
  .get(getSuppliers)
  .post(createSupplier);

router.route("/:id")
  .get(getSupplier)
  .patch(updateSupplier)
  .delete(deleteSupplier);

export default router;