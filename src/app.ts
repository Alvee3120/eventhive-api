import express from "express";
import { errorHandler } from "./middleware/error.middleware";
import { authRoutes } from "./modules/auth/auth.routes";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ success: true, message: "EventHive API is running", data: null });
});

app.use("/api/v1/auth", authRoutes);

app.use(errorHandler); 
export default app;