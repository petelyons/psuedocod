export function formatSpecimen(n: number): string {
  return String(n).padStart(3, "0");
}

export function specimenCount(n: number): string {
  return `${n} ${n === 1 ? "specimen" : "specimens"}`;
}
