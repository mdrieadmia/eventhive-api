import type { Request, Response } from "express";
import { bookingService } from "./booking.service";
import sendResponse from "../../utils/sendResponse";
import AppError from "../../utils/appError";

const bookEventTickets = async(req:Request, res:Response)=>{
    const result = await bookingService.bookEventTicketsInDB(req.body, req.user.id)
    sendResponse(res,{
        statusCode: 201,
        success: true,
        message: "Tickets booked successfully",
        data : result
    })
}

const getUserBooking = async(req:Request, res:Response)=>{
    const result = await bookingService.getUserBookingFromDB(req.user.id)
    sendResponse(res,{
        statusCode: 200,
        success: true,
        message: "Bookings retrieved successfully",
        data : result
    })
}

const cancelBooking = async(req:Request, res:Response)=>{
    const id = Number(req.params.id)
    if (!Number.isInteger(id) || id <= 0) {
        throw new AppError(400, "Invalid id");
    }

    const result = await bookingService.cancelBookingInDB(id, req.user.id);

    sendResponse(res, {
        statusCode: 200,
        success: true,
        message: "Booking cancelled successfully",
        data: result,
    });

}

export const bookingController = {
    bookEventTickets,
    getUserBooking,
    cancelBooking
}