import { AppError } from "./AppError";

export const parseId = (
  value: string | string[] | undefined,
  label = "id"
): number => {
  const raw = typeof value === "string" ? value : undefined;
  const id = raw && /^\d+$/.test(raw) ? Number(raw) : NaN;

  if (!Number.isInteger(id) || id < 1 || id > 2147483647) {
    throw new AppError(400, `Invalid ${label}`, [
      { field: label, message: "Must be a positive integer" },
    ]);
  }
  return id;
};