import { and, eq, sql } from "drizzle-orm";

import { db } from "../db/client";
import { invoices, transactions } from "../db/schema";

type Txn = Parameters<Parameters<typeof db.transaction>[0]>[0];

const CARD_FEE_RATE = 0.02;

export async function nextInvoiceNo(tx: Txn) {
  const year = new Date().getUTCFullYear();
  const prefix = `INV-${year}-`;
  const [row] = await tx
    .select({ used: sql<number>`count(*)::int` })
    .from(invoices)
    .where(sql`${invoices.invoiceNo} like ${`${prefix}%`}`);
  let seq = 1000 + Number(row?.used ?? 0) + 1;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    const candidate = `${prefix}${seq}`;
    const [taken] = await tx
      .select({ id: invoices.id })
      .from(invoices)
      .where(eq(invoices.invoiceNo, candidate))
      .limit(1);
    if (!taken) return candidate;
    seq += 1;
  }
  return `${prefix}${Date.now()}`;
}

export async function issueInvoiceForPayment(
  tx: Txn,
  input: {
    orderId: string;
    orderNo: string;
    totalCents: number;
    method: string;
  }
) {
  const now = new Date();
  const [existing] = await tx
    .select({ id: invoices.id, invoiceNo: invoices.invoiceNo })
    .from(invoices)
    .where(eq(invoices.orderId, input.orderId))
    .limit(1);
  if (existing) return existing;

  const captured = input.method !== "cod";
  const [invoice] = await tx
    .insert(invoices)
    .values({
      invoiceNo: await nextInvoiceNo(tx),
      orderId: input.orderId,
      status: captured ? "paid" : "open",
      totalCents: input.totalCents,
      issuedAt: now,
      dueAt: captured
        ? null
        : new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
      paidAt: captured ? now : null,
    })
    .returning({ id: invoices.id, invoiceNo: invoices.invoiceNo });
  return invoice;
}

export async function recordCapturedPayment(
  tx: Txn,
  input: {
    orderId: string;
    orderNo: string;
    totalCents: number;
    method: string;
  }
) {
  if (input.method === "cod") return null;

  const feeCents = Math.round(input.totalCents * CARD_FEE_RATE);
  const [payment] = await tx
    .insert(transactions)
    .values({
      orderId: input.orderId,
      provider: input.method === "upi" ? "mock_upi" : "mock_card",
      providerRef: `PAY-${input.orderNo.replace("#", "")}-${Date.now()}`,
      amountCents: input.totalCents,
      feeCents: input.method === "card" ? feeCents : 0,
      netCents: input.totalCents - (input.method === "card" ? feeCents : 0),
      status: "succeeded",
    })
    .returning({ id: transactions.id });
  return payment;
}

export async function recordCashCollection(
  tx: Txn,
  input: { orderId: string; orderNo: string; totalCents: number }
) {
  const [payment] = await tx
    .insert(transactions)
    .values({
      orderId: input.orderId,
      provider: "cod_cash",
      providerRef: `COD-${input.orderNo.replace("#", "")}-${Date.now()}`,
      amountCents: input.totalCents,
      feeCents: 0,
      netCents: input.totalCents,
      status: "succeeded",
    })
    .returning({ id: transactions.id });

  await tx
    .update(invoices)
    .set({ status: "paid", paidAt: new Date(), dueAt: null })
    .where(
      and(eq(invoices.orderId, input.orderId), sql`${invoices.status} = 'open'`)
    );

  return payment;
}

export async function voidOpenInvoice(tx: Txn, orderId: string) {
  await tx
    .update(invoices)
    .set({ status: "void", dueAt: null })
    .where(
      and(eq(invoices.orderId, orderId), sql`${invoices.status} = 'open'`)
    );
}

export async function recordRefundTransaction(
  tx: Txn,
  input: {
    orderId: string;
    orderNo: string;
    amountCents: number;
    full: boolean;
  }
) {
  const [refund] = await tx
    .insert(transactions)
    .values({
      orderId: input.orderId,
      provider: "mock_card",
      providerRef: `REF-${input.orderNo.replace("#", "")}-${Date.now()}`,
      amountCents: -input.amountCents,
      feeCents: 0,
      netCents: -input.amountCents,
      status: "refunded",
    })
    .returning({ id: transactions.id });

  if (!refund) throw new Error("Refund transaction was not recorded");

  if (input.full) {
    await tx
      .update(invoices)
      .set({ status: "refunded" })
      .where(
        and(
          eq(invoices.orderId, input.orderId),
          sql`${invoices.status} <> 'refunded'`
        )
      );
  }

  return refund;
}
