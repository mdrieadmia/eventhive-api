import type { Request, Response, NextFunction } from 'express';
import { join } from 'node:path';
import { type Roles } from '../types';
import AppError from '../utils/appError';
import jwt, { decode, type JwtPayload } from 'jsonwebtoken';
import env from '../config/env';
import { pool } from '../config/db';
import { userInfo } from 'node:os';



const auth = (...roles:Roles[])=>{
    return async (req: Request, res:Response, next:NextFunction)=>{
        const tokenTxt = req.headers.authorization;
        if(!tokenTxt){
            throw new AppError(401, "Unauthorized Access")
        }

        const token = tokenTxt.startsWith("Bearer ") ? tokenTxt.slice(7) : tokenTxt;

        let userData : {id: number, role: "attendee" | "organizer"}
        try{
            userData = jwt.verify(token as string, env.jwt_secret as string) as typeof userData;
        }catch{
            throw new AppError(401, "Invalid or expired token")
        }

        if(!userData){
            throw new AppError(401, "Unauthorized access")
        }

        const currentUser = await pool.query(`
            SELECT * FROM users WHERE id = $1
            `, [userData.id]
        );

        if(currentUser.rowCount === 0){
            throw new AppError(404, "User does not exist");
        }

        console.log(roles)
        console.log(currentUser.rows[0].role)

        if(roles.length > 0 && !roles.includes(currentUser.rows[0].role)){
            throw new AppError(403, "Forbidden access")
        }

        req.user = {
            id: userData.id,
            role: userData.role
        }

        next();
    }
}

export default auth;