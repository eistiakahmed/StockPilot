import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createPurchaseOrderSchema = z.object({
  supplierId: z.string().min(1),
  referenceNumber: z.string().min(1),
  expectedDeliveryDate: z.string().optional(),
  status: z.enum(["pending", "approved", "received", "cancelled"]).default("pending"),
  notes: z.string().optional(),
});

const updatePurchaseOrderSchema = z.object({
  supplierId: z.string().min(1).optional(),
  referenceNumber: z.string().min(1).optional(),
  expectedDeliveryDate: z.string().optional(),
  status: z.enum(["pending", "approved", "received", "cancelled"]).optional(),
  notes: z.string().optional(),
});

export const getPurchaseOrders = async (req: Request, res: Response) => {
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
    message: "Purchase orders fetched successfully",
    data: purchaseOrders,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createPurchaseOrder = async (req: Request, res: Response) => {
  const result = createPurchaseOrderSchema.safeParse(req.body);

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

  const { supplierId, referenceNumber, expectedDeliveryDate, status, notes } = result.data;

  const purchaseOrder = await prisma.purchaseOrder.create({
    data: {
      supplierId,
      referenceNumber,
      ...(expectedDeliveryDate && { expectedDeliveryDate }),
      ...(status && { status }),
      ...(notes && { notes }),
    },
  });

  return res.status(201).json({
    success: true,
    message: "Purchase order created successfully",
    data: { purchaseOrder },
  });
};

export const getPurchaseOrder = async (req: Request, res: Response) => {
  const { id } = req.params;

  const purchaseOrder = await prisma.purchaseOrder.findUnique({
    where: { id },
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

  if (!purchaseOrder) {
    return res.status(404).json({
      success: false,
      message: "Purchase order not found",
    });
  }

  return res.json({
    success: true,
    message: "Purchase order retrieved successfully",
    data: { purchaseOrder },
  });
};

export const updatePurchaseOrder = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updatePurchaseOrderSchema.safeParse(req.body);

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

  const { supplierId, referenceNumber, expectedDeliveryDate, status, notes } = result.data;

  // If updating supplierId, check for duplicates
  if (supplierId) {
    const existingSupplier = await prisma.supplier.findUnique({
      where: { id: supplierId },
    });

    if (!existingSupplier) {
      return res.status(400).json({
        success: false,
        message: "Supplier not found",
      });
    }
  }

  const purchaseOrder = await prisma.purchaseOrder.update({
    where: { id },
    data: {
      ...(supplierId && { supplierId }),
      ...(referenceNumber && { referenceNumber }),
      ...(expectedDeliveryDate && { expectedDeliveryDate }),
      ...(status && { status }),
      ...(notes && { notes }),
    },
  });

  if (!purchaseOrder) {
    return res.status(404).json({
      success: false,
      message: "Purchase order not found",
    });
  }

  return res.json({
    success: true,
    message: "Purchase order updated successfully",
    data: { purchaseOrder },
  });
};

export const deletePurchaseOrder = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if purchase order has items
  const hasItems = await prisma.purchaseOrderItem.count({
    where: { purchaseOrderId: id },
  });

  if (hasItems > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete purchase order with existing items",
    });
  }

  await prisma.purchaseOrder.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Purchase order deleted successfully",
  });
};