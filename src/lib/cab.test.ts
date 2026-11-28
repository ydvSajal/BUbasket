import { test } from "node:test";
import assert from "node:assert/strict";
import { dayLabel, departureOf, nextSlot, timeUntil } from "./cab.ts";

test("nextSlot rounds up and rolls over midnight", () => {
  assert.deepEqual(nextSlot(new Date(2026, 0, 10, 9, 1)), { date: "2026-01-10", time: "09:30" });
  assert.deepEqual(nextSlot(new Date(2026, 0, 10, 9, 30)), { date: "2026-01-10", time: "10:00" });
  assert.deepEqual(nextSlot(new Date(2026, 0, 10, 23, 45)), { date: "2026-01-11", time: "00:00" });
});

test("nextSlot keeps the local date just after midnight", () => {
  assert.equal(nextSlot(new Date(2026, 0, 10, 0, 10)).date, "2026-01-10");
});

test("departure labels", () => {
  const now = new Date(2026, 0, 10, 12, 0);
  const at = (ride_date: string, ride_time: string) => departureOf({ ride_date, ride_time });
  assert.equal(dayLabel(at("2026-01-10", "18:00:00"), now), "Today");
  assert.equal(dayLabel(at("2026-01-11", "06:00"), now), "Tomorrow");
  assert.equal(timeUntil(at("2026-01-10", "11:59"), now), "Departed");
  assert.equal(timeUntil(at("2026-01-10", "12:45"), now), "in 45m");
  assert.equal(timeUntil(at("2026-01-10", "14:10"), now), "in 2h 10m");
  assert.equal(timeUntil(at("2026-01-13", "12:00"), now), "in 3d");
});
