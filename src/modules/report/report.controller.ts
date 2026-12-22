import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

export const getInventorySummary = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const [stockLevels, lowStockItems] = await prisma.$transaction([
    prisma.inventory.findMany({
      skip,
      take: limit,
      orderBy: { createdAt: "desc" },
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
    }),
    prisma.inventory.findMany({
      where: {
        reorderLevel: {
          lte: prisma.raw(`"quantity"`),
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
    }),
  ]);

  const total = await prisma.inventory.count();

  return res.json({
    success: true,
    message: "Inventory summary fetched successfully",
    data: {
      stockLevels,
      lowStockItems,
    },
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getStockMovementHistory = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const stockMovements = await prisma.stockMovement.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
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

  const total = await prisma.stockMovement.count();

  return res.json({
    success: true,
    message: "Stock movement history fetched successfully",
    data: stockMovements,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getPurchaseOrderSummary = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const purchaseOrders = await prisma.purchaseOrder.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      supplier: {
        select: {
          id: true,
          name: true,
        },
      },
      purchaseOrderItems: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
        },
      },
    },
  });

  const total = await prisma.purchaseOrder.count();

  return res.json({
    success: true,
    message: "Purchase order summary fetched successfully",
    data: purchaseOrders,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const getGoodsReceiptSummary = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const goodsReceipts = await prisma.goodsReceipt.findMany({
    skip,
    take: limit,
    orderBy: { receivedAt: "desc" },
    include: {
      purchaseOrder: {
        select: {
          id: true,
          referenceNumber: true,
          supplier: {
            select: {
              id: true,
              name: true,
            },
          },
        },
      },
      goodsReceiptItems: {
        include: {
          product: {
            select: {
              id: true,
              name: true,
              sku: true,
            },
          },
        },
      },
    },
  });

  const total = await prisma.goodsReceipt.count();

  return res.json({
    success: true,
    message: "Goods receipt summary fetched successfully",
    data: goodsReceipts,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};