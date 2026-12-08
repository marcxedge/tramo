/** Seconds since midnight to hh:mm:ss. */
export function hms(seconds: number): string {
  const s = Math.round(seconds);
  return [Math.floor(s / 3600), Math.floor((s % 3600) / 60), s % 60]
    .map((v) => String(v).padStart(2, "0"))
    .join(":");
}

/** Fixed decimals with a decimal comma, as the exported Excel shows them in Spanish. */
export function decimal(value: number, digits: number): string {
  return value.toFixed(digits).replace(".", ",");
}

export function integer(value: number): string {
  return value.toLocaleString("es-ES");
}
