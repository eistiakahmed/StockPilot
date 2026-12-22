import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createDispatchSchema = z.object({
  warehouseId: z.string().min(1),
  referenceNumber: z.string().min(1),
  dispatchedAt: z.string().optional(),
  notes: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive,
  })),
});

const updateDispatchSchema = z.object({
  warehouseId: z.string().min(1).optional(),
  referenceNumber: z.string().min(1).optional(),
  dispatchedAt: z.string().optional(),
  notes: z.string().optional(),
  status: z.enum(["pending", "shipped", "delivered", "cancelled"]).optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive,
  })).optional(),
});

export const getDispatches = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const dispatches = await prisma.dispatch.findMany({
    skip,
    take: limit,
    orderBy: { dispatchedAt: "desc" },
    include: {
      warehouse: {
        select: {
          id: true,
          name: true,
        },
      },
      dispatchItems: {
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

  const total = await prisma.dispatch.count();

  return res.json({
    success: true,
    message: "Dispatches fetched successfully",
    data: dispatches,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createDispatch = async (req: Request, res: Response) => {
  const result = createDispatchSchema.safeParse(req.body);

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

  const { warehouseId, referenceNumber, dispatchedAt, notes, items } = result.data;

  const dispatch = await prisma.$transaction(async (tx) => {
    const d = await tx.dispatch.create({
      data: {
        warehouseId,
        referenceNumber,
        ...(dispatchedAt && { dispatchedAt }),
        ...(notes && { notes }),
      },
    });

    // Create dispatch items and update inventory (reduce stock)
    for (const item of items) {
      // Get current stock at warehouse
      const inventory = await tx.inventory.findFirst({
        where: {
          productId: item.productId,
          warehouseId,
        },
      });

      if (!inventory || inventory.quantity < item.quantity) {
        throw new Error(`Insufficient stock for product ${item.productId} at warehouse ${warehouseId}`);
      }

      // Create dispatch item
      await tx.dispatchItem.create({
        data: {
          dispatchId: d.id,
          productId: item.productId,
          quantity: item.quantity,
        },
      });

      // Reduce stock at warehouse
      await tx.inventory.update({
        where: { id: inventory.id },
        data: {
          quantity: inventory.quantity - item.quantity,
        },
      });
    }

    return d;
  });

  return res.status(201).json({
    success: true,
    message: "Dispatch created successfully",
    data: { dispatch },
  });
};

export const getDispatch = async (req: Request, res: Response) => {
  const { id } = req.params;

  const dispatch = await prisma.dispatch.findUnique({
    where: { id },
    include: {
      warehouse: {
        select: {
          id: true,
          name: true,
        },
      },
      dispatchItems: {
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

  if (!dispatch) {
    return res.status(404).json({
      success: false,
      message: "Dispatch not found",
    });
  }

  return res.json({
    success: true,
    message: "Dispatch retrieved successfully",
    data: { dispatch },
  });
};

export const updateDispatch = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateDispatchSchema.safeParse(req.body);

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

  const { warehouseId, referenceNumber, dispatchedAt, notes, status, items } = result.data;

  const dispatch = await prisma.dispatch.update({
    where: { id },
    data: {
      ...(warehouseId && { warehouseId }),
      ...(referenceNumber && { referenceNumber }),
      ...(dispatchedAt && { dispatchedAt }),
      ...(notes && { notes }),
      ...(status && { status }),
    },
  });

  if (!dispatch) {
    return res.status(404).json({
      success: false,
      message: "Dispatch not found",
    });
  }

  return res.json({
    success: true,
    message: "Dispatch updated successfully",
    data: { dispatch },
  });
};

export const deleteDispatch = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if dispatch has items
  const hasItems = await prisma.dispatchItem.count({
    where: { dispatchId: id },
  });

  if (hasItems > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete dispatch with existing items",
    });
  }

  await prisma.dispatch.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Dispatch deleted successfully",
  });
};