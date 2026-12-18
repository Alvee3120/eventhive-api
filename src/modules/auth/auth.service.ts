import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import type { SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import type { LoginInput, SignupInput } from "./auth.validation";

const SALT_ROUNDS = 10; // spec allows 8 to 12

const signup = async (input: SignupInput) => {
  const { name, email, password, role = "attendee" } = input;

  const existing = await pool.query("SELECT id FROM users WHERE email = $1", [
    email,
  ]);
  if (existing.rows.length > 0) {
    throw new AppError(409, "Email already registered");
  }

  const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);

  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [name, email, hashedPassword, role]
    );
    return result.rows[0];
  } catch (err) {
    // 23505 = unique violation (two signups with the same email at once)
    if ((err as { code?: string }).code === "23505") {
      throw new AppError(409, "Email already registered");
    }
    throw err;
  }
};

const login = async (input: LoginInput) => {
  const { email, password } = input;

  const result = await pool.query(
    "SELECT id, name, email, role, password FROM users WHERE email = $1",
    [email]
  );
  const user = result.rows[0];

  // same message for "no such user" and "wrong password" (spec requirement)
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const isMatch = await bcrypt.compare(password, user.password);
  if (!isMatch) {
    throw new AppError(401, "Invalid email or password");
  }

  const token = jwt.sign({ id: user.id, role: user.role }, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as NonNullable<SignOptions["expiresIn"]>,
  });

  return {
    token,
    user: { id: user.id, name: user.name, email: user.email, role: user.role },
  };
};

export const authService = { signup, login };