import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateEventInput, UpdateEventInput } from "./event.validation";

const EVENT_COLUMNS = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

const create = async (organizerId: number, input: CreateEventInput) => {
  const { title, description, category, date, location, total_seats, price } =
    input;

  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${EVENT_COLUMNS}`,
    [title, description, category, date, location, total_seats, price, organizerId]
  );
  return result.rows[0];
};

const list = async (search: string | undefined) => {
  if (search) {
    const pattern = `%${search.replace(/[\\%_]/g, "\\$&")}%`;
    const result = await pool.query(
      `SELECT ${EVENT_COLUMNS} FROM events
       WHERE title ILIKE $1 OR description ILIKE $1
       ORDER BY created_at DESC, id DESC`,
      [pattern]
    );
    return result.rows;
  }

  const result = await pool.query(
    `SELECT ${EVENT_COLUMNS} FROM events ORDER BY created_at DESC, id DESC`
  );
  return result.rows;
};

export const eventService = { create, list };