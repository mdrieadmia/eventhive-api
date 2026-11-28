import type { Request, Response } from 'express';
import { eventService } from "./event.service";

const createEvent = async(req:Request, res:Response)=>{
    const result = await eventService.createEventInDB(req.body)
    console.log(result)
}

export const eventController = {
    createEvent,
};