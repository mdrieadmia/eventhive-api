import { pool } from "../../config/db";
import AppError from "../../utils/appError";
import type { ICreateEvent } from "./event.interface";

const createEventInDB = async (payload:ICreateEvent, organizer_id : number)=>{
    const {title, description, category, date, location, total_seats, price} = payload;
    if(!title || !description || !category || !date || !location || !total_seats || !price){
        throw new AppError(400, "Invalid Input")
    }
    console.log(title, description, category, date, location, total_seats, price, organizer_id)
   
    const result = await pool.query(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
        `, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);

    return result.rows[0];
}

const getAllEventFromDB = async()=>{
    const result = await pool.query(`
        SELECT * FROM events;
    `)
    return result.rows;
}

export const eventService = {
    createEventInDB,
    getAllEventFromDB
}