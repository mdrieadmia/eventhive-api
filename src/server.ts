import app from "./app";
import { initDB } from "./config/db";
import env from "./config/env";

initDB();

if (!process.env.VERCEL) {
  app.listen(env.port, () => {
    console.log(`Server is running on port ${env.port}`);
  });
}

export default app;