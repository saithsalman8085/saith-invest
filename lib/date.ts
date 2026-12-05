
const TIME_ZONE = "Asia/Karachi";

export function formatPakistanDate(value: string | Date) {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(new Date(value));
}

export function formatPakistanDateTime(value: string | Date) {
  return new Intl.DateTimeFormat("en-PK", {
    timeZone: TIME_ZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(new Date(value));
}
