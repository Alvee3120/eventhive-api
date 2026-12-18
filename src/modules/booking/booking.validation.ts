import { z } from "zod";

export const createBookingSchema = z.object({
  event_id: z
    .number("event_id must be a number")
    .int("event_id must be a whole number")
    .min(1, "Must be at least 1")
    .max(2147483647, "Too large"),
  tickets_booked: z
    .number("tickets_booked must be a number")
    .int("tickets_booked must be a whole number")
    .min(1, "Must be at least 1")
    .max(2147483647, "Too large"),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;