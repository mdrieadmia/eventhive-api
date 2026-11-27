import app from "./app";
import { initDB } from "./config/db";
import env from "./config/env";
import globalErrorHandler from "./middleware/error.middleware";

const main = async ()=>{
    await initDB();

    app.listen(env.port, () => {
        console.log(`The Exporess Server Is Running On PORT: ${env.port}`);
    })
}

main();