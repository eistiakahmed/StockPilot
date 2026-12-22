import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createGoodsReceiptSchema = z.object({
  purchaseOrderId: z.string().min(1),
  referenceNumber: z.string().min(1),
  receivedAt: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive,
    unitPrice: z.number().optional(),
  })),
});

const updateGoodsReceiptSchema = z.object({
  purchaseOrderId: z.string().min(1).optional(),
  referenceNumber: z.string().min(1).optional(),
  receivedAt: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive,
    unitPrice: z.number().optional(),
  })).optional(),
});

export const getGoodsReceipts = async (req: Request, res: Response) => {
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
    message: "Goods receipts fetched successfully",
    data: goodsReceipts,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createGoodsReceipt = async (req: Request, res: Response) => {
  const result = createGoodsReceiptSchema.safeParse(req.body);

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

  const { purchaseOrderId, referenceNumber, receivedAt, notes, items } = result.data;

  // Validate that the purchase order exists
  const purchaseOrder = await prisma.purchaseOrder.findUnique({
    where: { id: purchaseOrderId },
  });

  if (!purchaseOrder) {
    return res.status(400).json({
      success: false,
      message: "Purchase order not found",
    });
  }

  // Create the goods receipt in a transaction
  const goodsReceipt = await prisma.$transaction(async (tx) => {
    const receipt = await tx.goodsReceipt.create({
      data: {
        purchaseOrderId,
        referenceNumber,
        ...(receivedAt && { receivedAt }),
        ...(notes && { notes }),
      },
    });

    // Create goods receipt items and update inventory
    await tx.goodsReceiptItem.createMany({
      data: items.map((item) => ({
        goodsReceiptId: receipt.id,
        productId: item.productId,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
      })),
    });

    // Update inventory - add stock
    for (const item of items) {
      let inventory = await tx.inventory.findFirst({
        where: {
          productId: item.productId,
          warehouseId: purchaseOrder.warehouseId,
        },
      });

      if (inventory) {
        await tx.inventory.update({
          where: { id: inventory.id },
          data: {
            quantity: inventory.quantity + item.quantity,
          },
        });
      } else {
        // If no inventory record exists, create one
        // We need a warehouse - use the first warehouse or the one from the purchase order
        await tx.inventory.create({
          data: {
            productId: item.productId,
            warehouseId: purchaseOrder.warehouseId,
            quantity: item.quantity,
          },
        });
      }
    }

    return receipt;
  });

  return res.status(201).json({
    success: true,
    message: "Goods receipt created successfully",
    data: { goodsReceipt },
  });
};

export const getGoodsReceipt = async (req: Request, res: Response) => {
  const { id } = req.params;

  const goodsReceipt = await prisma.goodsReceipt.findUnique({
    where: { id },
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

  if (!goodsReceipt) {
    return res.status(404).json({
      success: false,
      message: "Goods receipt not found",
    });
  }

  return res.json({
    success: true,
    message: "Goods receipt retrieved successfully",
    data: { goodsReceipt },
  });
};

export const updateGoodsReceipt = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateGoodsReceiptSchema.safeParse(req.body);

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

  const { purchaseOrderId, referenceNumber, receivedAt, notes, items } = result.data;

  const goodsReceipt = await prisma.$transaction(async (tx) => {
    // Update the goods receipt
    const receipt = await tx.goodsReceipt.update({
      where: { id },
      data: {
        ...(purchaseOrderId && { purchaseOrderId }),
        ...(referenceNumber && { referenceNumber }),
        ...(receivedAt && { receivedAt }),
        ...(notes && { notes }),
      },
    });

    // If items are provided, replace them
    if (items !== undefined) {
      // Remove existing items
      await tx.goodsReceiptItem.deleteMany({
        where: { goodsReceiptId: id },
      });

      // Create new items
      await tx.goodsReceiptItem.createMany({
        data: items.map((item) => ({
          goodsReceiptId: receipt.id,
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      });

      // Update inventory based on new quantities
      for (const item of items) {
        let inventory = await tx.inventory.findFirst({
          where: {
            productId: item.productId,
            warehouseId: purchaseOrder?.warehouseId,
          },
        });

        if (inventory) {
          await tx.inventory.update({
            where: { id: inventory.id },
            data: {
              quantity: inventory.quantity + item.quantity,
            },
          });
        } else {
          await tx.inventory.create({
            data: {
              productId: item.productId,
              warehouseId: purchaseOrder?.warehouseId,
              quantity: item.quantity,
            },
          });
        }
      }
    }

    return receipt;
  });

  if (!goodsReceipt) {
    return res.status(404).json({
      success: false,
      message: "Goods receipt not found",
    });
  }

  return res.json({
    success: true,
    message: "Goods receipt updated successfully",
    data: { goodsReceipt },
  });
};

export const deleteGoodsReceipt = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if goods receipt has items
  const hasItems = await prisma.goodsReceiptItem.count({
    where: { goodsReceiptId: id },
  });

  if (hasItems > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete goods receipt with existing items",
    });
  }

  await prisma.goodsReceipt.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Goods receipt deleted successfully",
  });
};