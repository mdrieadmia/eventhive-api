import express, { type Application, type Request, type Response } from "express";
import cors from 'cors';
import globalErrorHandler from "./middleware/error.middleware";
import AppError from "./utils/appError";

const app:Application = express();
const corsOptions = {
      origin: ['http://localhost:5000'],
      credentials: true
    };

app.use(cors(corsOptions))
app.use(express.json());
app.use(express.text());
app.use(express.urlencoded({extended:true}))

app.get('/', (req:Request, res:Response) => {
  res.send("Server is running...")
})

app.use(globalErrorHandler)
export default app;