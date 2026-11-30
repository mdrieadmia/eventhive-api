import express, { type Application, type Request, type Response } from "express";
import cors from 'cors';
import globalErrorHandler from "./middleware/error.middleware";
import { authRoute } from "./modules/auth/auth.route";
import { eventRoute } from "./modules/event/event.route";
import { bookingRoute } from "./modules/booking/booking.route";

const app:Application = express();
const corsOptions = {
      origin: ['http://localhost:5000'],
      credentials: true
    };

app.use(cors(corsOptions))
app.use(express.json());
app.use(express.urlencoded({extended:true}))

app.use("/api/v1/auth", authRoute)
app.use("/api/v1/events", eventRoute)
app.use("/api/v1/bookings", bookingRoute)

app.get('/', (req:Request, res:Response) => {
  res.send("Server is running...")
})

app.use(globalErrorHandler)

export default app;