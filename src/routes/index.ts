import { Router } from "express";
import authRoutes from "../modules/auth";
import userRoutes from "../modules/user";
import productRoutes from "../modules/product";
import warehouseRoutes from "../modules/warehouse";
import supplierRoutes from "../modules/supplier";
import purchaseOrderRoutes from "../modules/purchase-order";
import goodsReceivingRoutes from "../modules/goods-receiving";
import stockRoutes from "../modules/stock";
import stockTransferRoutes from "../modules/stock-transfer";
import dispatchRoutes from "../modules/dispatch";
import shipmentRoutes from "../modules/shipment";
import reportRoutes from "../modules/report";
import aiRoutes from "../modules/ai";

const router = Router();

router.use("/api/auth", authRoutes);
router.use("/api/users", userRoutes);
router.use("/api/products", productRoutes);
router.use("/api/warehouses", warehouseRoutes);
router.use("/api/suppliers", supplierRoutes);
router.use("/api/purchase-orders", purchaseOrderRoutes);
router.use("/api/grn", goodsReceivingRoutes);
router.use("/api/stock", stockRoutes);
router.use("/api/transfers", stockTransferRoutes);
router.use("/api/dispatches", dispatchRoutes);
router.use("/api/shipments", shipmentRoutes);
router.use("/api/reports", reportRoutes);
router.use("/api/ai", aiRoutes);

export default router;