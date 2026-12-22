import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createStockTransferSchema = z.object({
  fromWarehouseId: z.string().min(1),
  toWarehouseId: z.string().min(1),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive,
  })),
  notes: z.string().optional(),
});

const updateStockTransferSchema = z.object({
  fromWarehouseId: z.string().min(1).optional(),
  toWarehouseId: z.string().min(1).optional(),
  status: z.enum(["pending", "in-transit", "received", "cancelled"]).optional(),
  notes: z.string().optional(),
});

export const getStockTransfers = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const stockTransfers = await prisma.stockTransfer.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      fromWarehouse: {
        select: {
          id: true,
          name: true,
        },
      },
      toWarehouse: {
        select: {
          id: true,
          name: true,
        },
      },
      stockTransferItems: {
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

  const total = await prisma.stockTransfer.count();

  return res.json({
    success: true,
    message: "Stock transfers fetched successfully",
    data: stockTransfers,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createStockTransfer = async (req: Request, res: Response) => {
  const result = createStockTransferSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue: any) => ({
        field: issue.path[0],
        message: issue.message,
      })),
    });
  }

  const { fromWarehouseId, toWarehouseId, items, notes } = result.data;

  if (fromWarehouseId === toWarehouseId) {
    return res.status(400).json({
      success: false,
      message: "From and to warehouses must be different",
    });
  }

  const stockTransfer = await prisma.$transaction(async (tx) => {
    const transfer = await tx.stockTransfer.create({
      data: {
        fromWarehouseId,
        toWarehouseId,
        ...(notes && { notes }),
      },
    });

    // Create stock transfer items and update inventory
    for (const item of items) {
      // Get current stock at from warehouse
      const fromInventory = await tx.inventory.findFirst({
        where: {
          productId: item.productId,
          warehouseId: fromWarehouseId,
        },
      });

      if (!fromInventory || fromInventory.quantity < item.quantity) {
        throw new Error(`Insufficient stock for product ${item.productId} at warehouse ${fromWarehouseId}`);
      }

      // Create transfer item
      await tx.stockTransferItem.create({
        data: {
          stockTransferId: transfer.id,
          productId: item.productId,
          quantity: item.quantity,
        },
      });

      // Reduce stock at from warehouse
      await tx.inventory.update({
        where: { id: fromInventory.id },
        data: {
          quantity: fromInventory.quantity - item.quantity,
        },
      });

      // Get or create inventory at to warehouse
      let toInventory = await tx.inventory.findFirst({
        where: {
          productId: item.productId,
          warehouseId: toWarehouseId,
        },
      });

      if (toInventory) {
        await tx.inventory.update({
          where: { id: toInventory.id },
          data: {
            quantity: toInventory.quantity + item.quantity,
          },
        });
      } else {
        await tx.inventory.create({
          data: {
            productId: item.productId,
            warehouseId: toWarehouseId,
            quantity: item.quantity,
          },
        });
      }
    }

    return transfer;
  });

  return res.status(201).json({
    success: true,
    message: "Stock transfer created successfully",
    data: { stockTransfer },
  });
};

export const getStockTransfer = async (req: Request, res: Response) => {
  const { id } = req.params;

  const stockTransfer = await prisma.stockTransfer.findUnique({
    where: { id },
    include: {
      fromWarehouse: {
        select: {
          id: true,
          name: true,
        },
      },
      toWarehouse: {
        select: {
          id: true,
          name: true,
        },
      },
      stockTransferItems: {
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

  if (!stockTransfer) {
    return res.status(404).json({
      success: false,
      message: "Stock transfer not found",
    });
  }

  return res.json({
    success: true,
    message: "Stock transfer retrieved successfully",
    data: { stockTransfer },
  });
};

export const updateStockTransfer = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateStockTransferSchema.safeParse(req.body);

  if (!result.success) {
    return res.status(400).json({
      success: false,
      message: "Validation failed",
      errors: result.error.issues.map((issue: any) => ({
        field: issue.path[0],
        message: issue.message,
      })),
    });
  }

  const { fromWarehouseId, toWarehouseId, status, notes } = result.data;

  const stockTransfer = await prisma.stockTransfer.update({
    where: { id },
    data: {
      ...(fromWarehouseId && { fromWarehouseId }),
      ...(toWarehouseId && { toWarehouseId }),
      ...(status && { status }),
      ...(notes !== undefined && { notes }),
    },
  });

  if (!stockTransfer) {
    return res.status(404).json({
      success: false,
      message: "Stock transfer not found",
    });
  }

  return res.json({
    success: true,
    message: "Stock transfer updated successfully",
    data: { stockTransfer },
  });
};

export const deleteStockTransfer = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if stock transfer has items
  const hasItems = await prisma.stockTransferItem.count({
    where: { stockTransferId: id },
  });

  if (hasItems > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete stock transfer with existing items",
    });
  }

  await prisma.stockTransfer.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Stock transfer deleted successfully",
  });
};