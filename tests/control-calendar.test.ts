import { describe, expect, it } from "vitest";
import { mondayOf, omskDate, shiftDay } from "@/lib/control-calendar";

describe("Control Center calendar", () => {
  it("uses the Omsk day even when UTC still shows Sunday", () => {
    expect(omskDate(new Date("2026-12-13T17:59:59Z"))).toBe("2026-12-13");
    expect(omskDate(new Date("2026-12-13T18:00:00Z"))).toBe("2026-12-14");
  });
  it("keeps all seven days together at the year boundary", () => {
    const monday = "2026-12-28";
    expect(mondayOf(monday)).toBe(monday);
    expect(mondayOf("2027-01-03")).toBe(monday);
    expect(shiftDay(monday, 7)).toBe("2027-01-04");
    expect(shiftDay("2027-01-04", -7)).toBe(monday);
    expect(shiftDay("2028-03-01", -1)).toBe("2028-02-29");
  });
});
