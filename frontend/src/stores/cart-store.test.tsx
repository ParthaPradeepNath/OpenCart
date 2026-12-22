import type { ReactNode } from "react";

import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { CartProvider, useCart } from "./cart-store";

const STORAGE_KEY = "opencart.store.bag.v1";

const lamp = {
  id: "lamp",
  slug: "lamp",
  name: "Walnut Lamp",
  priceCents: 24_900,
  category: "Lighting",
  stock: 3,
  imageUrl: null,
};

const chair = {
  id: "chair",
  slug: "chair",
  name: "Oak Chair",
  priceCents: 50_000,
  category: null,
  stock: 5,
  imageUrl: null,
};

function wrapper({ children }: { children: ReactNode }) {
  return <CartProvider>{children}</CartProvider>;
}

function renderCart() {
  return renderHook(() => useCart(), { wrapper });
}

describe("CartProvider", () => {
  it("starts empty", () => {
    const { result } = renderCart();

    expect(result.current.lines).toEqual([]);
    expect(result.current.count).toBe(0);
    expect(result.current.subtotalCents).toBe(0);
  });

  it("hydrates valid lines from storage and drops broken ones", () => {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify([
        { ...lamp, qty: 2 },
        { ...chair, qty: 0 },
        { id: 3, qty: 1 },
      ])
    );

    const { result } = renderCart();

    expect(result.current.lines).toHaveLength(1);
    expect(result.current.count).toBe(2);
    expect(result.current.subtotalCents).toBe(49_800);
  });

  it("ignores malformed storage", () => {
    window.localStorage.setItem(STORAGE_KEY, "{not json");

    expect(renderCart().result.current.lines).toEqual([]);
  });

  it("adds lines, computes totals and persists", () => {
    const { result } = renderCart();

    act(() => result.current.add(lamp, 2));
    act(() => result.current.add(chair));

    expect(result.current.count).toBe(3);
    expect(result.current.subtotalCents).toBe(99_800);

    const stored = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "[]");
    expect(stored).toHaveLength(2);
  });

  it("merges repeat additions and caps at available stock", () => {
    const { result } = renderCart();

    act(() => result.current.add(lamp, 2));
    act(() => result.current.add(lamp, 5));

    expect(result.current.lines).toHaveLength(1);
    expect(result.current.lines[0]?.qty).toBe(3);
    expect(result.current.count).toBe(3);
  });

  it("clamps quantities and removes empty lines", () => {
    const { result } = renderCart();

    act(() => result.current.add(lamp));
    act(() => result.current.setQty("lamp", 99));
    expect(result.current.lines[0]?.qty).toBe(3);

    act(() => result.current.setQty("lamp", 0));
    expect(result.current.lines).toEqual([]);
  });

  it("removes and clears lines", () => {
    const { result } = renderCart();

    act(() => result.current.add(lamp));
    act(() => result.current.add(chair));
    act(() => result.current.remove("lamp"));
    expect(result.current.lines.map((line) => line.id)).toEqual(["chair"]);

    act(() => result.current.clear());
    expect(result.current.lines).toEqual([]);
    expect(result.current.count).toBe(0);
  });

  it("opens the bag when the cart grows", () => {
    const { result } = renderCart();

    expect(result.current.isOpen).toBe(false);

    act(() => result.current.add(lamp));
    expect(result.current.isOpen).toBe(true);

    act(() => result.current.closeBag());
    expect(result.current.isOpen).toBe(false);

    act(() => result.current.openBag());
    expect(result.current.isOpen).toBe(true);
  });
});
