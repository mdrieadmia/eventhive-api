import dotenv from "dotenv"
import path from 'path'


dotenv.config({path:path.join(process.cwd(), ".env")});

const env = {
    port : process.env.PORT,
    connection_string : process.env.DATABASE_URL,
    jwt_secret : process.env.JWT_SECRET,
    jwt_expire_in : process.env.JWT_EXPIRES_IN || "7d" as any
}

export default env;