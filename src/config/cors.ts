import cors from "cors";

export const corsOptions = {
  origin: (origin: string | undefined, callback: (err: Error | null, allowed?: boolean) => void) => {
    const allowedOrigins = ["http://localhost:3000", "http://localhost:3001", "https://yourdomain.com"];

    // Allow requests with no origin (like curl requests, mobile apps, etc.)
    if (!origin) {
      return callback(null, true);
    }

    if (allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(null, true); // Allow all, or you can set callback(new Error('Not allowed by CORS'))
    }
  },
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  allowedHeaders: ["Content-Type", "Authorization"],
  credentials: true,
  maxAge: 86400,
};