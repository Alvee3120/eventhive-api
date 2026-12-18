import { pool } from "../../config/db";
import { AppError } from "../../utils/AppError";
import type { CreateBookingInput } from "./booking.validation";

const BOOKING_COLUMNS = `id, event_id, attendee_id, tickets_booked,
  total_price, status, created_at, updated_at`;

const create = async (attendeeId: number, input: CreateBookingInput) => {
  const { event_id, tickets_booked } = input;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const found = await client.query(
      `SELECT id, price, date, available_seats, organizer_id
       FROM events WHERE id = $1 FOR UPDATE`,
      [event_id]
    );
    const event = found.rows[0];

    // rule 1: event must exist
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    // rule 2: organizers cannot book their own events
    if (event.organizer_id === attendeeId) {
      throw new AppError(403, "Organizers cannot book tickets for their own events");
    }
    // rule 3: event must not have passed
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot book tickets for an event that has already passed");
    }
    // rule 4: enough seats
    if (event.available_seats < tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    // rule 6: decrement seats, then insert the booking
    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $1, updated_at = NOW()
       WHERE id = $2`,
      [tickets_booked, event_id]
    );

    // rule 5: total_price = price * tickets (calculated by Postgres, exact decimals)
    const result = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3::int, $4::numeric * $3::int)
       RETURNING ${BOOKING_COLUMNS}`,
      [event_id, attendeeId, tickets_booked, event.price]
    );

    await client.query("COMMIT");
    return result.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    // 22003 = numeric overflow (price * tickets too big for the column)
    if ((err as { code?: string }).code === "22003") {
      throw new AppError(400, "Total price is too large");
    }
    throw err;
  } finally {
    client.release();
  }
};

export const bookingService = { create };