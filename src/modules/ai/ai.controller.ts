import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

export const getAiStats = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const [totalProducts, totalWarehouses, totalSuppliers, totalStockValue] = await prisma.$transaction([
    prisma.product.count(),
    prisma.warehouse.count(),
    prisma.supplier.count(),
    prisma.inventory.findMany({
      select: {
        product: {
          select: {
            price: true,
          },
        },
        quantity: true,
      },
    }).then((inv) => inv.reduce((sum, item) => sum + (item.product?.price ?? 0) * item.quantity, 0)),
  ]);

  const totalPurchaseOrders = await prisma.purchaseOrder.count();
  const totalGoodsReceipts = await prisma.goodsReceipt.count();

  return res.json({
    success: true,
    message: "AI statistics fetched successfully",
    data: {
      totalProducts,
      totalWarehouses,
      totalSuppliers,
      totalStockValue,
      totalPurchaseOrders,
      totalGoodsReceipts,
    },
    meta: {
      page,
      limit,
    },
  });
};

export const getInventoryAlerts = async (req: Request, res: Response) => {
  const lowStockItems = await prisma.inventory.findMany({
    where: {
      quantity: prisma.raw(`"reorderLevel"` <= `"quantity"`),
    },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
        },
      },
      warehouse: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  return res.json({
    success: true,
    message: "Inventory alerts fetched successfully",
    data: lowStockItems,
  });
};

export const getSalesForecast = async (req: Request, res: Response) => {
  const period = req.query.period as "7d" | "30d" | "90d" || "30d";

  const since = new Date();
  since.setDate(since.getDate() - (period === "7d" ? 7 : period === "30d" ? 30 : 90));

  const movements = await prisma.stockMovement.findMany({
    where: {
      createdAt: {
        gte: since,
      },
    },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  // Simple forecast: count movements per product
  const productMovementCounts: Record<string, number> = {};
  movements.forEach((movement) => {
    const key = movement.productId;
    productMovementCounts[key] = (productMovementCounts[key] || 0) + 1;
  });

  const forecast = Object.entries(productMovementCounts).map(([productId, count]) => ({
    productId,
    movementCount: count,
  }));

  return res.json({
    success: true,
    message: "Sales forecast fetched successfully",
    data: forecast,
  });
};