import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

export const getStockLevels = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const stockLevels = await prisma.inventory.findMany({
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

  const total = await prisma.inventory.count();

  return res.json({
    success: true,
    message: "Stock levels fetched successfully",
    data: stockLevels,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const updateStockLevel = async (req: Request, res: Response) => {
  const { id } = req.params;
  const { quantity } = req.body;

  if (quantity === undefined || quantity < 0) {
    return res.status(400).json({
      success: false,
      message: "Valid quantity (non-negative number) required",
    });
  }

  const inventory = await prisma.inventory.update({
    where: { id },
    data: { quantity },
  });

  if (!inventory) {
    return res.status(404).json({
      success: false,
      message: "Inventory record not found",
    });
  }

  return res.json({
    success: true,
    message: "Stock level updated successfully",
    data: { inventory },
  });
};

export const getStockByProduct = async (req: Request, res: Response) => {
  const { productId } = req.params;

  const inventory = await prisma.inventory.findMany({
    where: { productId },
    include: {
      warehouse: {
        select: {
          id: true,
          name: true,
        },
      },
    },
  });

  const total = await prisma.inventory.count({ where: { productId } });

  return res.json({
    success: true,
    message: "Stock levels for product fetched successfully",
    data: inventory,
    meta: {
      total,
    },
  });
};

export const getStockByWarehouse = async (req: Request, res: Response) => {
  const { warehouseId } = req.params;

  const inventory = await prisma.inventory.findMany({
    where: { warehouseId },
    include: {
      product: {
        select: {
          id: true,
          name: true,
          sku: true,
        },
      },
    },
  });

  const total = await prisma.inventory.count({ where: { warehouseId } });

  return res.json({
    success: true,
    message: "Stock levels for warehouse fetched successfully",
    data: inventory,
    meta: {
      total,
    },
  });
};