export interface Clock {
  now(): Date;
}
export const systemClock: Clock = { now: () => new Date() };
export const DAYS_60 = 60 * 24 * 60 * 60 * 1000;
