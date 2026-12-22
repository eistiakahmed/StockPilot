import express, { Request, Response, NextFunction } from "express";
import helmet from "helmet";
import cors from "cors";
import morgan from "morgan";
import bodyParser from "body-parser";
import { prisma } from "./config/database";
import { errorHandler } from "./middlewares/error.middleware";
import { notFoundHandler } from "./middlewares/notFound.middleware";
import { corsOptions } from "./config/cors";
import authRoutes from "./modules/auth/routes";
import userRoutes from "./modules/user/routes";
import productRoutes from "./modules/product/routes";
import warehouseRoutes from "./modules/warehouse/routes";
import supplierRoutes from "./modules/supplier/routes";
import purchaseOrderRoutes from "./modules/purchase-order/routes";
import goodsReceivingRoutes from "./modules/goods-receiving/routes";
import stockRoutes from "./modules/stock/routes";
import stockTransferRoutes from "./modules/stock-transfer/routes";
import dispatchRoutes from "./modules/dispatch/routes";
import shipmentRoutes from "./modules/shipment/routes";
import reportRoutes from "./modules/report/routes";
import aiRoutes from "./modules/ai/routes";

const app = express();

// Security middleware
app.use(helmet());
app.use(cors(corsOptions));

// Parsing middleware
app.use(bodyParser.json({ limit: "10kb" }));
app.use(bodyParser.urlencoded({ extended: true }));
app.use(morgan("combined"));

// Health check endpoint
app.get("/api/health", (req: Request, res: Response) => {
  res.json({
    success: true,
    message: "API is healthy",
    status: "ok",
    timestamp: new Date().toISOString(),
  });
});

// API routes
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/products", productRoutes);
app.use("/api/warehouses", warehouseRoutes);
app.use("/api/suppliers", supplierRoutes);
app.use("/api/purchase-orders", purchaseOrderRoutes);
app.use("/api/grn", goodsReceivingRoutes);
app.use("/api/stock", stockRoutes);
app.use("/api/transfers", stockTransferRoutes);
app.use("/api/dispatches", dispatchRoutes);
app.use("/api/shipments", shipmentRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/ai", aiRoutes);

// 404 handler
app.use(notFoundHandler);

// Global error handler
app.use(errorHandler);

export default app;