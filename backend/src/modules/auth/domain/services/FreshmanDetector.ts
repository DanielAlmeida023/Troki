export function isFreshman(email: string, now: Date): boolean {
  const match = /^([0-9]{4})[0-9]{4}@pucp\.edu\.pe$/.exec(email);
  const year = new Intl.DateTimeFormat('en-US', {
    year: 'numeric',
    timeZone: 'America/Lima',
  }).format(now);
  return match?.[1] === year;
}
