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
    if ((err as { code?: string }).code === "22003") {
      throw new AppError(400, "Total price is too large");
    }
    throw err;
  } finally {
    client.release();
  }
};


const listForUser = async (userId: number) => {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title AS event_title,
            e.date AS event_date, e.location AS event_location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC, b.id DESC`,
    [userId]
  );

  return result.rows.map((row) => ({
    id: row.id,
    event: {
      id: row.event_id,
      title: row.event_title,
      date: row.event_date,
      location: row.event_location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  }));
};

const cancel = async (bookingId: number, userId: number) => {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // 1) read the booking without a lock, only to learn its event and owner
    const first = await client.query(
      "SELECT id, event_id, attendee_id FROM bookings WHERE id = $1",
      [bookingId]
    );
    const found = first.rows[0];

    if (!found) {
      throw new AppError(404, "Booking not found");
    }
    if (found.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }

    // 2) lock the event first, then the booking.
    //    The same order is used everywhere, which avoids deadlocks.
    const eventResult = await client.query(
      "SELECT id, date FROM events WHERE id = $1 FOR UPDATE",
      [found.event_id]
    );
    const event = eventResult.rows[0];

    const bookingResult = await client.query(
      "SELECT id, tickets_booked, status FROM bookings WHERE id = $1 FOR UPDATE",
      [bookingId]
    );
    const booking = bookingResult.rows[0];

    if (!event || !booking) {
      throw new AppError(404, "Booking not found");
    }

    // rule 2: already cancelled
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }
    // rule 3: event already started
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError(400, "Cannot cancel a booking after the event has started");
    }

    // rule 4: cancel the booking and give the seats back
    const updated = await client.query(
      `UPDATE bookings SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING ${BOOKING_COLUMNS}`,
      [bookingId]
    );
    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $1, updated_at = NOW()
       WHERE id = $2`,
      [booking.tickets_booked, found.event_id]
    );

    await client.query("COMMIT");
    return updated.rows[0];
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
};

export const bookingService = { create,listForUser,cancel };