import express from "express";
import { errorHandler } from "./middleware/error.middleware";
import { authRoutes } from "./modules/auth/auth.routes";
import { eventRoutes } from "./modules/event/event.routes";
import { bookingRoutes } from "./modules/booking/booking.routes";
const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ success: true, message: "EventHive API is running", data: null });
});

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/events", eventRoutes);
app.use("/api/v1/bookings", bookingRoutes);

app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

app.use(errorHandler); 
export default app;