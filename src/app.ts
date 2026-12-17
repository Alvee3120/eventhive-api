import express from "express";
import { errorHandler } from "./middleware/error.middleware";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ success: true, message: "EventHive API is running", data: null });
});


app.use(errorHandler); 

export default app;