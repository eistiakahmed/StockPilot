export const ApiResponse = {
  success: <T>(res: any, data: T, message: string, statusCode: number = 200) => {
    res.status(statusCode).json({
      success: true,
      message,
      data,
      meta: data && typeof data === "object" && "page" in data ? (data as any).meta : undefined,
    });
  },

  pagination: <T>(
    res: any,
    data: T[],
    page: number,
    limit: number,
    total: number
  ) => {
    const totalPages = Math.ceil(total / limit);
    return ApiResponse.success(res, {
      data,
      meta: { page, limit, total, totalPages },
    }, 200);
  },
};