import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/appError";

const globalErrorHandler = (err: Error | AppError, req: Request, res: Response, next: NextFunction) => {
    let statusCode = 500;
    let message = "Internal Server Error";
    let errors = undefined;

    if (err instanceof AppError) {
        statusCode = err.statusCode;
        message = err.message;
        errors = err.errors;
    }

    res.status(statusCode).json({
        success: false,
        message,
        errors : errors
    });
};

export default globalErrorHandler;