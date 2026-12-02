import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/appError";

const globalErrorHandler = (err: Error | AppError, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500;
    let message = "Internal Server Error";

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
    }

    if ((err as any).type === "entity.parse.failed") { 
        statusCode = 400; message = "Invalid JSON body"; 
    }

    res.status(statusCode).json({
        success: false,
        message,
    });
};

export default globalErrorHandler;