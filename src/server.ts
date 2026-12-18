import app from "./app";
import { env } from "./config/env";
import { initDB } from "./config/db";

const start = async () => {
  await initDB();
  console.log("Database ready");

  app.listen(env.PORT, () => {
    console.log(`Server running on port ${env.PORT}`);
  });
};

start().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});