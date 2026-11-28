import type { Request, Response } from 'express';
import { eventService } from "./event.service";
import sendResponse from '../../utils/sendResponse';
import { get } from 'http';

const createEvent = async(req:Request, res:Response)=>{
    const result = await eventService.createEventInDB(req.body, req.user.id)
    sendResponse(res, {
        statusCode : 200,
        success : true,
        message: "Event created successfully",
        data: result
    })
}

const getAllEvent = async(req:Request, res:Response) =>{
    const result = await eventService.getAllEventFromDB();
    sendResponse(res, {
        statusCode : 200,
        success : true,
        message: "Events retrieved successfully",
        data: result
    })
}

export const eventController = {
    createEvent,
    getAllEvent,
};