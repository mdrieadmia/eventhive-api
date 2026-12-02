import { pool } from "../../config/db";
import AppError from "../../utils/appError";
import type { ICreateEvent } from "./event.interface";

const createEventInDB = async (payload:ICreateEvent, organizer_id : number)=>{
    const {title, description, category, date, location, total_seats, price} = payload;
    if (typeof title !== "string" || !title.trim() || typeof description !== "string" || !description.trim() || typeof category !== "string" || !category.trim() || typeof location !== "string" || !location.trim() || isNaN(new Date(date).getTime()) || !Number.isInteger(total_seats) ||total_seats <= 0 || typeof price !== "number" || price < 0) {
        throw new AppError(400, "Validation Error");
    }
   
    const result = await pool.query(`
        INSERT INTO events(title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
        `, [title, description, category, date, location, total_seats, total_seats, price, organizer_id]);

    return result.rows[0];
}

const getAllEventFromDB = async (search: string) => {
  if (search) {
    const result = await pool.query(
      `SELECT * FROM events WHERE title ILIKE $1 OR description ILIKE $1 ORDER BY created_at DESC`,
      [`%${search}%`]
    );
    return result.rows;
  }
  const result = await pool.query(`SELECT * FROM events ORDER BY created_at DESC`)
  return result.rows;
};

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

const updateEventIntoDB = async(id:number, userId:number, payload:Record<string, any>)=>{

    const event = await pool.query(`
        SELECT * FROM events WHERE id = $1
        `, [id]
    );

    if(event.rowCount === 0){
        throw new AppError(404, 'Event not found');
    }

    if(event.rows[0].organizer_id !== userId){
        throw new AppError(403, 'You can not update this event');
    }

    const { title, description, category, date, location, total_seats, price } = payload;

    if(title !== undefined && (typeof title !== "string")){
        throw new AppError(400, "Invalid title");
    }

    if (description !== undefined && (typeof description !== "string" )) {
        throw new AppError(400, "Invalid description");
    }

    if (category !== undefined && (typeof category !== "string")) {
        throw new AppError(400, "Invalid category");
    }

    if (location !== undefined && (typeof location !== "string")) {
        throw new AppError(400, "Invalid location");
    }

    if (date !== undefined && isNaN(new Date(date).getTime())){
        throw new AppError(400, "Invalid date");
    }

    if (total_seats !== undefined && (!Number.isInteger(total_seats) || total_seats <= 0)){
        throw new AppError(400, "Invalid total_seats");
    } 

    if (price !== undefined && (typeof price !== "number" || price < 0)) {
        throw new AppError(400, "Invalid price");
    }

    const allowed = ["title", "description", "category", "date", "location", "total_seats", "price"];
    
    const fields = ["title", "description", "category", "date", "location", "total_seats", "price"];

    const data = fields.map((field) => payload[field] !== undefined);

    if (!data.includes(true)) {
        throw new AppError(400, "At least one field is required");
    }

    const old = event.rows[0];
    const newTitle = payload.title ?? old.title;
    const newDescription = payload.description ?? old.description;
    const newCategory = payload.category ?? old.category;
    const newDate = payload.date ?? old.date;
    const newLocation = payload.location ?? old.location;
    const newTotal_seats = payload.total_seats ?? old.total_seats;
    const newPrice = payload.price ?? old.price;


    if (!Number.isInteger(newTotal_seats) || newTotal_seats <= 0 ||
        Number(newPrice) < 0 || isNaN(Number(newPrice)) ||
        isNaN(new Date(newDate).getTime())) {
        throw new AppError(400, "Invalid Input");
    }

    let available_seats = old.available_seats;
    if (payload.total_seats !== undefined) {
        const sold = await pool.query(
            `SELECT COALESCE(SUM(tickets_booked), 0) AS sold
             FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
            [id]
        );
        available_seats = total_seats - Number(sold.rows[0].sold);
        if (available_seats < 0) {
            throw new AppError(400, "Total seats cannot be less than tickets already sold");
        }
    }

    const result = await pool.query(
        `UPDATE events
         SET title = $1, description = $2, category = $3, date = $4, location = $5,
             total_seats = $6, available_seats = $7, price = $8, updated_at = NOW()
         WHERE id = $9
         RETURNING *`,
        [newTitle, newDescription, newCategory, newDate, newLocation, newTotal_seats, available_seats, newPrice, id]
    );

    return result.rows[0];

}

const deleteEventFromDB = async(id:number, userId:number)=>{

    const event = await pool.query(`
        SELECT * FROM events WHERE id = $1
    `, [id])
    
    if(event.rowCount === 0){
        throw new AppError(404, "Event not found")
    }

    if(event.rows[0].organizer_id !== userId){
        throw new AppError(403, "You can not delete this event")
    }

    const booking = await pool.query(
        `SELECT id FROM bookings WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
    );

    if (booking.rowCount && booking.rowCount > 0) {
        throw new AppError(400, "Event has confirmed bookings and cannot be deleted");
    }

    await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
    
}
export const eventService = {
    createEventInDB,
    getAllEventFromDB,
    getSingleEventFromDB,
    updateEventIntoDB,
    deleteEventFromDB
}