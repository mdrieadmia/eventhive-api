import app from "./app";
import { initDB } from "./config/db";
import env from "./config/env";

const main = ()=>{
    initDB();

    app.listen(env.port, () => {
        console.log(`The Exporess Server Is Running On PORT: ${env.port}`);
    })
}

main();