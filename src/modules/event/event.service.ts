import { pool } from "../../config/db";
import AppError from "../../utils/appError";
import type { ICreateEvent } from "./event.interface";

const createEventInDB = async (payload:ICreateEvent, organizer_id : number)=>{
    const {title, description, category, date, location, total_seats, price} = payload;
    if(!title || !description || !category || !date || !location || !total_seats || typeof price !== "number" || price < 0){
        throw new AppError(400, "Invalid Input")
    }
   
    const result = await pool.query(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
        `, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);

    return result.rows[0];
}

const getAllEventFromDB = async()=>{
    const result = await pool.query(`
        SELECT * FROM events ORDER BY created_at DESC
    `);
    return result.rows;
}

const getSingleEventFromDB = async(id:number)=>{

    const event = await pool.query(`
        SELECT * FROM events WHERE id = $1
    `, [id])
    
    if(event.rowCount === 0){
        throw new AppError(404, "Event not found")
    }

    const organizer = await pool.query(`
        SELECT id, name, email FROM users WHERE id = $1
    `, [event.rows[0].organizer_id])

    const { created_at, updated_at, ...others } = event.rows[0];

    return {
        ...others,
        organizer: organizer.rows[0],
        created_at,
        updated_at,
    };
}

export const eventService = {
    createEventInDB,
    getAllEventFromDB,
    getSingleEventFromDB
}