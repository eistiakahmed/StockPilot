import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createProductSchema = z.object({
  sku: z.string().min(1),
  name: z.string().min(1),
  category: z.string().optional(),
  unit: z.string().min(1),
  reorderLevel: z.number().int().default(10),
});

const updateProductSchema = z.object({
  sku: z.string().min(1).optional(),
  name: z.string().min(1).optional(),
  category: z.string().optional(),
  unit: z.string().min(1).optional(),
  reorderLevel: z.number().int().optional(),
});

export const getProducts = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const products = await prisma.product.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
    include: {
      inventory: {
        select: {
          warehouse: {
            select: {
              id: true,
              name: true,
            },
          },
          _count: {
            select: { stockMovements: true },
          },
        },
      },
    },
  });

  const total = await prisma.product.count();

  const formattedProducts = products.map((product) => ({
    ...product,
    inventory: product.inventory.map((inv) => ({
      warehouse: inv.warehouse,
      quantity: inv.quantity,
      stockMovements: inv._count.stockMovements,
    })),
  }));

  return res.json({
    success: true,
    message: "Products fetched successfully",
    data: formattedProducts,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createProduct = async (req: Request, res: Response) => {
  const result = createProductSchema.safeParse(req.body);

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

  const { sku, name, category, unit, reorderLevel } = result.data;

  const existingProduct = await prisma.product.findUnique({
    where: { sku },
  });

  if (existingProduct) {
    return res.status(400).json({
      success: false,
      message: "SKU already exists",
    });
  }

  const product = await prisma.product.create({
    data: {
      sku,
      name,
      category,
      unit,
      reorderLevel,
    },
  });

  return res.status(201).json({
    success: true,
    message: "Product created successfully",
    data: { product },
  });
};

export const getProduct = async (req: Request, res: Response) => {
  const { id } = req.params;

  const product = await prisma.product.findUnique({
    where: { id },
    include: {
      inventory: {
        include: {
          warehouse: true,
        },
      },
      supplierProducts: {
        include: {
          supplier: true,
        },
      },
    },
  });

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Product not found",
    });
  }

  return res.json({
    success: true,
    message: "Product retrieved successfully",
    data: { product },
  });
};

export const updateProduct = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateProductSchema.safeParse(req.body);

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

  const { sku, name, category, unit, reorderLevel } = result.data;

  // If updating SKU, check for duplicates
  if (sku) {
    const existingProduct = await prisma.product.findUnique({
      where: { sku },
    });

    if (existingProduct && existingProduct.id !== id) {
      return res.status(400).json({
        success: false,
        message: "SKU already exists",
      });
    }
  }

  const product = await prisma.product.update({
    where: { id },
    data: {
      ...(sku && { sku }),
      ...(name && { name }),
      ...(category && { category }),
      ...(unit && { unit }),
      ...(reorderLevel !== undefined && { reorderLevel }),
    },
  });

  if (!product) {
    return res.status(404).json({
      success: false,
      message: "Product not found",
    });
  }

  return res.json({
    success: true,
    message: "Product updated successfully",
    data: { product },
  });
};

export const deleteProduct = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if product has related records
  const hasRelated = await prisma.$transaction([
    prisma.purchaseOrderItem.count({ where: { productId: id } }),
    prisma.goodsReceiptItem.count({ where: { productId: id } }),
    prisma.stockTransferItem.count({ where: { productId: id } }),
    prisma.dispatchItem.count({ where: { productId: id } }),
    prisma.inventory.count({ where: { productId: id } }),
  ]);

  if (hasRelated.some((count) => count > 0)) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete product with related records. Consider deactivating instead.",
    });
  }

  await prisma.product.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Product deleted successfully",
  });
};