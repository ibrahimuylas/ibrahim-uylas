// Compare London calendar dates so summer-time changes do not shorten a week.
export function ageInWeeks(birthDate, now = new Date()) {
  const today = new Intl.DateTimeFormat('en-CA', {timeZone:'Europe/London', year:'numeric', month:'2-digit', day:'2-digit'}).format(now);
  return Math.floor((Date.parse(today) - Date.parse(birthDate)) / (7 * 86400000));
}
