import type { ErrorDetail } from "../types";

class AppError extends Error {
    public readonly statusCode : number;
    public readonly errors : ErrorDetail[] | undefined;

    constructor(statusCode:number, message:string, errors?:ErrorDetail[]){
        super(message);
        this.statusCode = statusCode;
        this.name = "AppError";
        this.errors = errors;
        Error.captureStackTrace(this, this.constructor);
    }
}

export default AppError;