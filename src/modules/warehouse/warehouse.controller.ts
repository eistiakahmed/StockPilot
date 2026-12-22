import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createWarehouseSchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  location: z.string().optional(),
  capacity: z.number().int().default(1000),
});

const updateWarehouseSchema = z.object({
  name: z.string().min(1).optional(),
  code: z.string().min(1).optional(),
  location: z.string().optional(),
  capacity: z.number().int().optional(),
});

export const getWarehouses = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const warehouses = await prisma.warehouse.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
  });

  const total = await prisma.warehouse.count();

  return res.json({
    success: true,
    message: "Warehouses fetched successfully",
    data: warehouses,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createWarehouse = async (req: Request, res: Response) => {
  const result = createWarehouseSchema.safeParse(req.body);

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

  const { name, code, location, capacity } = result.data;

  const existingWarehouse = await prisma.warehouse.findUnique({
    where: { code },
  });

  if (existingWarehouse) {
    return res.status(400).json({
      success: false,
      message: "Warehouse code already exists",
    });
  }

  const warehouse = await prisma.warehouse.create({
    data: {
      name,
      code,
      location,
      capacity,
    },
  });

  return res.status(201).json({
    success: true,
    message: "Warehouse created successfully",
    data: { warehouse },
  });
};

export const getWarehouse = async (req: Request, res: Response) => {
  const { id } = req.params;

  const warehouse = await prisma.warehouse.findUnique({
    where: { id },
  });

  if (!warehouse) {
    return res.status(404).json({
      success: false,
      message: "Warehouse not found",
    });
  }

  return res.json({
    success: true,
    message: "Warehouse retrieved successfully",
    data: { warehouse },
  });
};

export const updateWarehouse = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateWarehouseSchema.safeParse(req.body);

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

  const { name, code, location, capacity } = result.data;

  // If updating code, check for duplicates
  if (code) {
    const existingWarehouse = await prisma.warehouse.findUnique({
      where: { code },
    });

    if (existingWarehouse && existingWarehouse.id !== id) {
      return res.status(400).json({
        success: false,
        message: "Warehouse code already exists",
      });
    }
  }

  const warehouse = await prisma.warehouse.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(code && { code }),
      ...(location && { location }),
      ...(capacity !== undefined && { capacity }),
    },
  });

  if (!warehouse) {
    return res.status(404).json({
      success: false,
      message: "Warehouse not found",
    });
  }

  return res.json({
    success: true,
    message: "Warehouse updated successfully",
    data: { warehouse },
  });
};

export const deleteWarehouse = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if warehouse has inventory records
  const hasRelated = await prisma.inventory.count({
    where: { warehouseId: id },
  });

  if (hasRelated > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete warehouse with existing inventory records",
    });
  }

  await prisma.warehouse.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Warehouse deleted successfully",
  });
};