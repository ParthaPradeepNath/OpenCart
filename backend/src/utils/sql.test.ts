import { describe, expect, it } from "vitest";

import { rows } from "./sql";

describe("rows", () => {
  it("passes through plain arrays", () => {
    expect(rows<number>([1, 2, 3])).toEqual([1, 2, 3]);
  });

  it("unwraps driver result objects", () => {
    expect(rows<number>({ rows: [1, 2] })).toEqual([1, 2]);
  });

  it("returns an empty array for unexpected shapes", () => {
    expect(rows(null)).toEqual([]);
    expect(rows(undefined)).toEqual([]);
    expect(rows({ rows: "nope" })).toEqual([]);
  });
});
