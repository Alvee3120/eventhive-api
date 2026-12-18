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
const getById = async (id: number) => {
  const result = await pool.query(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at,
            u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );

  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
};

const UPDATABLE_FIELDS = [
  "title",
  "description",
  "category",
  "date",
  "location",
  "total_seats",
  "price",
] as const;

const update = async (
  id: number,
  userId: number,
  input: UpdateEventInput
) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");


    const found = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );
    const event = found.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only modify your own events");
    }

    // build the SET part from the fields that were actually sent
    const sets: string[] = [];
    const values: unknown[] = [];

    for (const field of UPDATABLE_FIELDS) {
      const value = input[field];
      if (value !== undefined) {
        values.push(value);
        sets.push(`${field} = $${values.length}`);
      }
    }

    if (input.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold: number = soldResult.rows[0]?.sold ?? 0;
      const available = input.total_seats - sold;

      if (available < 0) {
        throw new AppError(
          400,
          "total_seats cannot be lower than the number of tickets already sold"
        );
      }

      values.push(available);
      sets.push(`available_seats = $${values.length}`);
    }

    sets.push("updated_at = NOW()");
    values.push(id);

    const result = await client.query(
      `UPDATE events SET ${sets.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${EVENT_COLUMNS}`,
      values
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

const remove = async (id: number, userId: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const found = await client.query(
      "SELECT id, organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );
    const event = found.rows[0];

    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id !== userId) {
      throw new AppError(403, "You can only delete your own events");
    }

    const confirmed = await client.query(
      `SELECT 1 FROM bookings
       WHERE event_id = $1 AND status = 'confirmed'
       LIMIT 1`,
      [id]
    );
    if (confirmed.rows.length > 0) {
      throw new AppError(
        400,
        "Cannot delete an event that has confirmed bookings"
      );
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);

    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};
export const eventService = { create, list , getById,update,remove};