
import { pool } from "../../config/db";
import env from "../../config/env";
import AppError from "../../utils/appError";
import type { IUserLogIn, IUserSignUp } from "./auth.interface";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

const signUpUserIntoDB = async (payload: IUserSignUp) => {
    const { name, email, password, role } = payload;

    if (!name || !email || !password) {
        throw new AppError(400, "Invalid Input");
    }
    
    const approveRoles = ["attendee", "organizer"];
    if (role && !approveRoles.includes(role)) {
        throw new AppError(400, "Invalid Input");
    }
    
    const existUser = await pool.query(
        `SELECT id FROM users WHERE email = $1`,
        [email]
    );

    if (existUser.rowCount && existUser.rowCount > 0) {
        throw new AppError(409, "Email already registered!");
    }

    const hashPassword = await bcrypt.hash(password, 10);

    const result = await pool.query(
        `INSERT INTO users(name, email, password, role)
         VALUES($1, $2, $3, COALESCE($4, 'attendee'))
         RETURNING id, name, email, role, created_at, updated_at`,
        [name, email, hashPassword, role]
    );

    return result.rows[0];
};

const loginUserIntoDB = async (payload : IUserLogIn) =>{
    const { email, password } = payload;

    if (!email || !password) {
        throw new AppError(400, "Bad request");;
    }

    const user = await pool.query(
        `SELECT * FROM users WHERE email = $1`,
        [email]
    );

    if (user.rowCount === 0) {
        throw new AppError(401, "Invalid email or password");
    }

    const matchedPassword = await bcrypt.compare(password, user?.rows[0]?.password)

    if(!matchedPassword){
        throw new AppError(401,"Invalid email or password")
    }

    const jwtPayload = {
        id: user.rows[0].id,
        role : user.rows[0].role
    }

    const accessToken = jwt.sign(jwtPayload, env.jwt_secret as string, {expiresIn: env.jwt_expire_in});

    const currentUser = {
        id: user.rows[0].id,
        name: user.rows[0].name,
        email: user.rows[0].email,
        role : user.rows[0].role
    }

    return {
        token: accessToken,
        user: currentUser
    }

}

export const authService = {
    signUpUserIntoDB,
    loginUserIntoDB
};
