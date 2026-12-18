import { AppError } from "./AppError";

export const parseId = (value: string | undefined, label = "id"): number => {
  const id = value && /^\d+$/.test(value) ? Number(value) : NaN;

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new AppError(400, `Invalid ${label}`, [
      { field: label, message: "Must be a positive integer" },
    ]);
  }
  return id;
};