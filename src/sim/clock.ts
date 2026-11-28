import { DAY_SECONDS, START_HOUR } from '../config';

/** Game clock: one day is DAY_SECONDS of real time at speed 1. Speed 0 pauses. */
export class Clock {
  hour = START_HOUR;
  speed = 1;

  update(dtMs: number): void {
    this.hour = (this.hour + (dtMs / 1000 / DAY_SECONDS) * 24 * this.speed) % 24;
  }

  get text(): string {
    const m = Math.floor(this.hour * 60);
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  }
}
