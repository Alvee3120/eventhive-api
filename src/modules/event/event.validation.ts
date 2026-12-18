import { z } from "zod";

const dateField = z
  .string("Date is required")
  .refine((v) => !Number.isNaN(Date.parse(v)), "Must be a valid date");

export const createEventSchema = z.object({
  title: z.string("Title is required").trim().min(1, "Title is required"),
  description: z
    .string("Description is required")
    .trim()
    .min(1, "Description is required"),
  category: z.string("Category is required").trim().min(1, "Category is required"),
  date: dateField,
  location: z.string("Location is required").trim().min(1, "Location is required"),
  total_seats: z
    .number("total_seats must be a number")
    .int("total_seats must be a whole number")
    .min(1, "Must be at least 1")
    .max(2147483647, "Too large"),
  price: z
    .number("price must be a number")
    .min(0, "Must be 0 or greater")
    .max(99999999.99, "Too large"),
});

export const updateEventSchema = createEventSchema
  .partial()
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
    path: ["body"],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;