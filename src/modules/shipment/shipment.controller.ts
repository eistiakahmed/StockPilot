import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createShipmentSchema = z.object({
  recipientName: z.string().min(1),
  recipientAddress: z.string().min(1),
  recipientPhone: z.string().optional(),
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive,
  })),
  notes: z.string().optional(),
});

const updateShipmentSchema = z.object({
  recipientName: z.string().min(1).optional(),
  recipientAddress: z.string().min(1).optional(),
  recipientPhone: z.string().optional(),
  status: z.enum(["pending", "shipped", "delivered", "cancelled"]).optional(),
  notes: z.string().optional(),
});

export const getShipments = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const shipments = await prisma.shipment.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      items: {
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

  const total = await prisma.shipment.count();

  return res.json({
    success: true,
    message: "Shipments fetched successfully",
    data: shipments,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createShipment = async (req: Request, res: Response) => {
  const result = createShipmentSchema.safeParse(req.body);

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

  const { recipientName, recipientAddress, recipientPhone, items, notes } = result.data;

  const shipment = await prisma.$transaction(async (tx) => {
    const s = await tx.shipment.create({
      data: {
        recipientName,
        recipientAddress,
        ...(recipientPhone && { recipientPhone }),
        ...(notes && { notes }),
      },
    });

    // Create shipment items
    for (const item of items) {
      await tx.shipmentItem.create({
        data: {
          shipmentId: s.id,
          productId: item.productId,
          quantity: item.quantity,
        },
      });
    }

    return s;
  });

  return res.status(201).json({
    success: true,
    message: "Shipment created successfully",
    data: { shipment },
  });
};

export const getShipment = async (req: Request, res: Response) => {
  const { id } = req.params;

  const shipment = await prisma.shipment.findUnique({
    where: { id },
    include: {
      items: {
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

  if (!shipment) {
    return res.status(404).json({
      success: false,
      message: "Shipment not found",
    });
  }

  return res.json({
    success: true,
    message: "Shipment retrieved successfully",
    data: { shipment },
  });
};

export const updateShipment = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateShipmentSchema.safeParse(req.body);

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

  const { recipientName, recipientAddress, recipientPhone, status, notes } = result.data;

  const shipment = await prisma.shipment.update({
    where: { id },
    data: {
      ...(recipientName && { recipientName }),
      ...(recipientAddress && { recipientAddress }),
      ...(recipientPhone && { recipientPhone }),
      ...(status && { status }),
      ...(notes !== undefined && { notes }),
    },
  });

  if (!shipment) {
    return res.status(404).json({
      success: false,
      message: "Shipment not found",
    });
  }

  return res.json({
    success: true,
    message: "Shipment updated successfully",
    data: { shipment },
  });
};

export const deleteShipment = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if shipment has items
  const hasItems = await prisma.shipmentItem.count({
    where: { shipmentId: id },
  });

  if (hasItems > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete shipment with existing items",
    });
  }

  await prisma.shipment.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Shipment deleted successfully",
  });
};