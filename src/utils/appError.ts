class AppError extends Error {
    public readonly statusCode : number;
    constructor(statusCode:number, messsage:string){
        super(messsage);
        this.statusCode = statusCode;
        this.name = "AppError"
        Error.captureStackTrace(this, this.constructor);
    }
}

export default AppError;