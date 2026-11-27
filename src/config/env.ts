import dotenv from "dotenv"
import { dot } from "node:test/reporters";
import path from 'path'

dotenv.config({path:path.join(process.cwd(), ".env")});

const env = {
    port : process.env.PORT,
    connection_string : process.env.DATABASE_URL,
    jwt_secret : process.env.JWT_SECRET,
}

export default env;