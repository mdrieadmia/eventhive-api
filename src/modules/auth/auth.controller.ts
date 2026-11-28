import type {Request, Response}  from 'express';
import AppError from '../../utils/appError';
import { authService } from './auth.service';
import sendResponse from '../../utils/sendResponse';

const signUpUser = async(req:Request, res:Response)=>{
    if(!req.body){
        throw new AppError(400, "Invalid Input");
    }
    const result = await authService.signUpUserIntoDB(req.body)
        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User registered successfully",
            data: result
        })
}

const loginUser = async(req:Request, res:Response)=>{
    if(!req.body){
        throw new AppError(400, "Invalid Input");
    }

    const result = await authService.loginUserIntoDB(req.body)

    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Login successful",
        data: result
    })
}

export const authController = {
    signUpUser,
    loginUser,
}