import { Request, Response } from "express";
import { prisma } from "../config/database";
import { validate } from "../../middlewares/validate.middleware";
import { z } from "zod";

const createSupplierSchema = z.object({
  name: z.string().min(1),
  contactName: z.string().optional(),
  email: z.string().email(),
  phone: z.string().optional(),
  address: z.string().optional(),
});

const updateSupplierSchema = z.object({
  name: z.string().min(1).optional(),
  contactName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  address: z.string().optional(),
});

export const getSuppliers = async (req: Request, res: Response) => {
  const page = Number(req.query.page) || 1;
  const limit = Number(req.query.limit) || 10;
  const skip = (page - 1) * limit;

  const suppliers = await prisma.supplier.findMany({
    skip,
    take: limit,
    orderBy: { createdAt: "desc" },
  });

  const total = await prisma.supplier.count();

  return res.json({
    success: true,
    message: "Suppliers fetched successfully",
    data: suppliers,
    meta: {
      page,
      limit,
      total,
      totalPages: Math.ceil(total / limit),
    },
  });
};

export const createSupplier = async (req: Request, res: Response) => {
  const result = createSupplierSchema.safeParse(req.body);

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

  const { name, contactName, email, phone, address } = result.data;

  const existingSupplier = await prisma.supplier.findUnique({
    where: { email },
  });

  if (existingSupplier) {
    return res.status(400).json({
      success: false,
      message: "Supplier email already exists",
    });
  }

  const supplier = await prisma.supplier.create({
    data: {
      name,
      contactName,
      email,
      phone,
      address,
    },
  });

  return res.status(201).json({
    success: true,
    message: "Supplier created successfully",
    data: { supplier },
  });
};

export const getSupplier = async (req: Request, res: Response) => {
  const { id } = req.params;

  const supplier = await prisma.supplier.findUnique({
    where: { id },
  });

  if (!supplier) {
    return res.status(404).json({
      success: false,
      message: "Supplier not found",
    });
  }

  return res.json({
    success: true,
    message: "Supplier retrieved successfully",
    data: { supplier },
  });
};

export const updateSupplier = async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = updateSupplierSchema.safeParse(req.body);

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

  const { name, contactName, email, phone, address } = result.data;

  // If updating email, check for duplicates
  if (email) {
    const existingSupplier = await prisma.supplier.findUnique({
      where: { email },
    });

    if (existingSupplier && existingSupplier.id !== id) {
      return res.status(400).json({
        success: false,
        message: "Supplier email already exists",
      });
    }
  }

  const supplier = await prisma.supplier.update({
    where: { id },
    data: {
      ...(name && { name }),
      ...(contactName && { contactName }),
      ...(email && { email }),
      ...(phone && { phone }),
      ...(address && { address }),
    },
  });

  if (!supplier) {
    return res.status(404).json({
      success: false,
      message: "Supplier not found",
    });
  }

  return res.json({
    success: true,
    message: "Supplier updated successfully",
    data: { supplier },
  });
};

export const deleteSupplier = async (req: Request, res: Response) => {
  const { id } = req.params;

  // Check if supplier has related products
  const hasRelated = await prisma.supplierProduct.count({
    where: { supplierId: id },
  });

  if (hasRelated > 0) {
    return res.status(400).json({
      success: false,
      message: "Cannot delete supplier with existing product associations",
    });
  }

  await prisma.supplier.delete({
    where: { id },
  });

  return res.json({
    success: true,
    message: "Supplier deleted successfully",
  });
};