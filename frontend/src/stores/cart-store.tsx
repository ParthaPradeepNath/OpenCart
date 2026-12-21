import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";

import type { CartLine } from "@/types/cart";

const STORAGE_KEY = "opencart.store.bag.v1";

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotalCents: number;
  isOpen: boolean;
  openBag: () => void;
  closeBag: () => void;
  add: (line: Omit<CartLine, "qty">, qty?: number) => void;
  setQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

function read(): CartLine[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as CartLine[];
    return Array.isArray(parsed)
      ? parsed.filter(
          (line) => line && typeof line.id === "string" && line.qty > 0
        )
      : [];
  } catch {
    return [];
  }
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [lines, setLines] = useState<CartLine[]>(() => read());
  const [isOpen, setIsOpen] = useState(false);
  const previousCount = useRef<number | null>(null);

  useEffect(() => {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
  }, [lines]);

  const count = lines.reduce((sum, line) => sum + line.qty, 0);
  const subtotalCents = lines.reduce(
    (sum, line) => sum + line.priceCents * line.qty,
    0
  );

  useEffect(() => {
    if (previousCount.current !== null && count > previousCount.current)
      setIsOpen(true);
    previousCount.current = count;
  }, [count]);

  const add = useCallback((line: Omit<CartLine, "qty">, qty = 1) => {
    setLines((current) => {
      const existing = current.find((item) => item.id === line.id);
      if (existing) {
        return current.map((item) =>
          item.id === line.id
            ? {
                ...item,
                qty: Math.min(item.qty + qty, Math.max(line.stock, 1)),
              }
            : item
        );
      }
      return [
        ...current,
        { ...line, qty: Math.min(qty, Math.max(line.stock, 1)) },
      ];
    });
  }, []);

  const setQty = useCallback((id: string, qty: number) => {
    setLines((current) =>
      current.flatMap((line) => {
        if (line.id !== id) return [line];
        const next = Math.min(Math.max(qty, 0), Math.max(line.stock, 1));
        return next === 0 ? [] : [{ ...line, qty: next }];
      })
    );
  }, []);

  const remove = useCallback((id: string) => {
    setLines((current) => current.filter((line) => line.id !== id));
  }, []);

  const clear = useCallback(() => setLines([]), []);

  const value = useMemo<CartContextValue>(
    () => ({
      lines,
      count,
      subtotalCents,
      isOpen,
      openBag: () => setIsOpen(true),
      closeBag: () => setIsOpen(false),
      add,
      setQty,
      remove,
      clear,
    }),
    [lines, count, subtotalCents, isOpen, add, setQty, remove, clear]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const context = useContext(CartContext);
  if (!context) throw new Error("useCart must be used inside CartProvider");
  return context;
}
