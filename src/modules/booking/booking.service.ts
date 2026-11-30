import { pool } from "../../config/db";
import AppError from "../../utils/appError";
import type { IBookEventTicket } from "./booking.interface";

const bookEventTicketsInDB = async(payload:IBookEventTicket, id:number)=>{
    const {event_id, tickets_booked} = payload;

    if (!Number.isInteger(event_id) || event_id <= 0 || !Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        throw new AppError(400, "Validation Error");
    }
    
    const event = await pool.query(`
        SELECT * FROM events WHERE id = $1
            `,
            [event_id]
        );

    if(event.rowCount === 0){
        throw new AppError(404, "Event not found")
    } 
    
    if(event.rows[0].organizer_id === id){
        throw new AppError(403, "Organizers cannot book their own events")
    } 

    if(event.rows[0].date < new Date()){
        throw new AppError(400, "The event date has already passed")
    } 

    if(event.rows[0].available_seats < tickets_booked){
        throw new AppError(400, "Sold Out / Insufficient seats")
    } 

    const totalPrice = event.rows[0].price * tickets_booked
    const currentAvailableSeat = event.rows[0].available_seats-tickets_booked

    await pool.query(`
        UPDATE events SET
        available_seats = $1,
        updated_at = NOW() WHERE id = $2
        `, [currentAvailableSeat, event_id]
    );

    const result = await pool.query(`
        INSERT INTO bookings(event_id, attendee_id, tickets_booked, total_price, status)
        VALUES($1, $2, $3, $4, $5) RETURNING *
        `, [event.rows[0].id, id, tickets_booked, totalPrice, "confirmed"]);

    return result.rows[0];
}

const getUserBookingFromDB = async(id:number)=>{
    const result = await pool.query(
        `SELECT b.id,
                json_build_object('id', e.id, 'title', e.title, 'date', e.date, 'location', e.location) AS event,
                b.tickets_booked,
                b.total_price,
                b.status,
                b.created_at
        FROM bookings b
        JOIN events e ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC`,
        [id]
    );
    return result.rows;
}

const cancelBookingInDB = async(bookingId:number, id: number)=>{
    const booking = await pool.query(`
        SELECT * FROM bookings WHERE id = $1
        `, [bookingId]
    );

    if (booking.rowCount === 0) {
        throw new AppError(404, "Booking not found");
    }

    const bookingData = booking.rows[0];

    if (bookingData.attendee_id !== id) {
        throw new AppError(403, "You can not cancel this booking");
    }

    if (bookingData.status === "cancelled") {
        throw new AppError(409, "Booking is already cancelled");
    }

    const event = await pool.query(
        `SELECT date FROM events WHERE id = $1`,
        [bookingData.event_id]
    );

    if (new Date(event.rows[0].date) < new Date()) {
        throw new AppError(400, "A booking cannot be cancelled after the event has started");
    }

    const result = await pool.query(
        `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
         WHERE id = $1 RETURNING *`,
        [bookingId]
    );

    await pool.query(
        `UPDATE events SET available_seats = available_seats + $1, updated_at = NOW()
         WHERE id = $2`,
        [bookingData.tickets_booked, bookingData.event_id]
    );

    return result.rows[0];
}

export const bookingService = {
    bookEventTicketsInDB,
    getUserBookingFromDB,
    cancelBookingInDB
}