export class ApiError extends Error {
  public statusCode: number;
  public errors: any[] | null;

  constructor(
    message: string,
    statusCode: number = 500,
    errors: any[] | null = null
  ) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
    Error.captureStackTrace(this, this.constructor);
  }
}