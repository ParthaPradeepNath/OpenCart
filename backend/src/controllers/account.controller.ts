import type { ProductReview, SavedAddress } from "@opencart/shared";
import { addressInputSchema, reviewInputSchema } from "@opencart/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import type { Request, Response } from "express";

import { db } from "../db/client";
import {
  addresses,
  customers,
  orderItems,
  orders,
  products,
  reviews,
  user,
  wishlistItems,
} from "../db/schema";
import {
  ensureCustomer,
  loadAccount,
  wishlistFor,
} from "../services/account.service";
import { wishlistItemSchema, wishlistMergeSchema } from "../validators/account";

export async function getAccount(request: Request, response: Response) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }

  const { customer, rows, spend, open } = await loadAccount(sessionUser);
  const wishlist = customer ? await wishlistFor(customer.id) : [];

  response.json({
    user: {
      id: sessionUser.id,
      name: sessionUser.name,
      email: sessionUser.email,
      image: sessionUser.image ?? null,
      role: sessionUser.role,
    },
    customer: customer
      ? {
          id: customer.id,
          segment: customer.segment,
          phone: customer.phone,
          since: customer.createdAt,
          emailOptIn: customer.emailOptIn,
        }
      : null,
    orders: rows,
    wishlist,
    totals: {
      orderCount: rows.length,
      lifetimeCents: spend,
      openCount: open,
    },
  });
  return;
}

export async function patchAccount(request: Request, response: Response) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }

  const body = (request.body ?? {}) as {
    name?: string;
    phone?: string;
    emailOptIn?: boolean;
  };
  const name = typeof body.name === "string" ? body.name.trim() : undefined;
  const phone = typeof body.phone === "string" ? body.phone.trim() : undefined;
  const emailOptIn =
    typeof body.emailOptIn === "boolean" ? body.emailOptIn : undefined;

  if (name !== undefined && name.length < 2) {
    response.status(422).json({ error: { message: "Enter your full name" } });
    return;
  }
  if (phone !== undefined && phone.length > 30) {
    response
      .status(422)
      .json({ error: { message: "That phone number is too long" } });
    return;
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  if (name !== undefined) {
    await db
      .update(user)
      .set({ name, updatedAt: new Date() })
      .where(eq(user.id, sessionUser.id));
    await db
      .update(customers)
      .set({ name })
      .where(eq(customers.id, customer.id));
  }
  if (phone !== undefined || emailOptIn !== undefined) {
    await db
      .update(customers)
      .set({
        ...(phone !== undefined ? { phone: phone || null } : {}),
        ...(emailOptIn !== undefined ? { emailOptIn } : {}),
      })
      .where(eq(customers.id, customer.id));
  }

  const {
    customer: refreshed,
    rows,
    spend,
    open,
  } = await loadAccount({
    ...sessionUser,
    name: name ?? sessionUser.name,
  });

  response.json({
    user: {
      id: sessionUser.id,
      name: name ?? sessionUser.name,
      email: sessionUser.email,
      image: sessionUser.image ?? null,
      role: sessionUser.role,
    },
    customer: refreshed
      ? {
          id: refreshed.id,
          segment: refreshed.segment,
          phone: refreshed.phone,
          since: refreshed.createdAt,
          emailOptIn: refreshed.emailOptIn,
        }
      : null,
    orders: rows,
    wishlist: refreshed ? await wishlistFor(refreshed.id) : [],
    totals: {
      orderCount: rows.length,
      lifetimeCents: spend,
      openCount: open,
    },
  });
  return;
}

export async function postAccountWishlist(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response
      .status(401)
      .json({ error: { message: "Sign in to save favourites" } });
    return;
  }

  const parsed = wishlistItemSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    response.status(422).json({
      error: {
        message: parsed.error.issues[0]?.message ?? "Pick a product to save",
      },
    });
    return;
  }
  const productId = parsed.data.productId;

  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product) {
    response
      .status(404)
      .json({ error: { message: "That product is no longer listed" } });
    return;
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }
  await db
    .insert(wishlistItems)
    .values({ customerId: customer.id, productId })
    .onConflictDoNothing();

  response.json({ wishlist: await wishlistFor(customer.id) });
  return;
}

export async function deleteAccountWishlistProductId(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response
      .status(401)
      .json({ error: { message: "Sign in to save favourites" } });
    return;
  }

  const productId = (request.params as { productId: string }).productId;
  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }
  await db
    .delete(wishlistItems)
    .where(
      and(
        eq(wishlistItems.customerId, customer.id),
        eq(wishlistItems.productId, productId)
      )
    );

  response.json({ wishlist: await wishlistFor(customer.id) });
  return;
}

export async function postAccountWishlistMerge(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response
      .status(401)
      .json({ error: { message: "Sign in to save favourites" } });
    return;
  }

  const parsed = wishlistMergeSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    response
      .status(422)
      .json({ error: { message: "Invalid wishlist payload" } });
    return;
  }
  const ids = parsed.data.productIds;

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  if (ids.length > 0) {
    const known = await db.select({ id: products.id }).from(products);
    const valid = new Set(known.map((row) => row.id));
    const rows = ids
      .filter((id) => valid.has(id))
      .map((productId) => ({ customerId: customer.id, productId }));
    if (rows.length > 0) {
      await db.insert(wishlistItems).values(rows).onConflictDoNothing();
    }
  }

  const saved = await wishlistFor(customer.id);
  response.json({
    wishlist: saved.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    ),
  });
  return;
}

export async function getAccountWishlist(request: Request, response: Response) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response
      .status(401)
      .json({ error: { message: "Sign in to see favourites" } });
    return;
  }
  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }
  const saved = await wishlistFor(customer.id);
  response.json({
    wishlist: saved.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    ),
  });
  return;
}

async function addressList(customerId: string): Promise<SavedAddress[]> {
  const rows = await db
    .select()
    .from(addresses)
    .where(eq(addresses.customerId, customerId))
    .orderBy(desc(addresses.isDefault), desc(addresses.createdAt));

  return rows.map((row) => ({
    id: row.id,
    label: row.label,
    line1: row.line1,
    line2: row.line2,
    city: row.city,
    region: row.region,
    postalCode: row.postalCode,
    country: row.country,
    isDefault: row.isDefault,
    createdAt: row.createdAt.toISOString(),
  }));
}

export async function getAccountAddresses(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  response.json({ items: await addressList(customer.id) });
  return;
}

export async function postAccountAddresses(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }

  const parsed = addressInputSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    response.status(422).json({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check the address",
      },
    });
    return;
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  await db.transaction(async (tx) => {
    if (parsed.data.isDefault)
      await tx
        .update(addresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(addresses.customerId, customer.id));
    await tx.insert(addresses).values({
      ...parsed.data,
      line2: parsed.data.line2 ?? null,
      customerId: customer.id,
    });
  });

  response.status(201).json({ items: await addressList(customer.id) });
  return;
}

export async function patchAccountAddressesId(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }

  const { id } = request.params as { id: string };
  const parsed = addressInputSchema.partial().safeParse(request.body ?? {});
  if (!parsed.success) {
    response.status(422).json({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check the address",
      },
    });
    return;
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  const existing = await db
    .select({ id: addresses.id })
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.customerId, customer.id)))
    .limit(1);
  if (!existing[0]) {
    response.status(404).json({ error: { message: "Address not found" } });
    return;
  }

  await db.transaction(async (tx) => {
    if (parsed.data.isDefault)
      await tx
        .update(addresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(addresses.customerId, customer.id));
    await tx
      .update(addresses)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(addresses.id, id));
  });

  response.json({ items: await addressList(customer.id) });
  return;
}

export async function deleteAccountAddressesId(
  request: Request,
  response: Response
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response.status(401).json({ error: { message: "Not signed in" } });
    return;
  }

  const { id } = request.params as { id: string };
  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  const [deleted] = await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.customerId, customer.id)))
    .returning({ id: addresses.id });
  if (!deleted) {
    response.status(404).json({ error: { message: "Address not found" } });
    return;
  }

  response.json({ items: await addressList(customer.id) });
  return;
}

function publicAuthor(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "Buyer";
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
  return last ? `${first} ${last[0]}.` : first;
}

export async function postAccountReviews(request: Request, response: Response) {
  const sessionUser = request.sessionUser;
  if (!sessionUser) {
    response
      .status(401)
      .json({ error: { message: "Sign in to write a review" } });
    return;
  }

  const parsed = reviewInputSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    response.status(422).json({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check your review",
      },
    });
    return;
  }

  const [product] = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(eq(products.id, parsed.data.productId))
    .limit(1);
  if (!product) {
    response
      .status(404)
      .json({ error: { message: "That product is no longer listed" } });
    return;
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer) {
    response
      .status(500)
      .json({ error: { message: "Couldn’t load your customer record" } });
    return;
  }

  const [purchase] = await db
    .select({ id: orderItems.id })
    .from(orderItems)
    .innerJoin(orders, eq(orders.id, orderItems.orderId))
    .where(
      and(
        eq(orderItems.productId, product.id),
        eq(orders.customerId, customer.id),
        sql`${orders.status}::text in ('paid', 'shipped', 'delivered')`
      )
    )
    .limit(1);

  const [saved] = await db
    .insert(reviews)
    .values({
      productId: product.id,
      customerId: customer.id,
      rating: parsed.data.rating,
      title: parsed.data.title,
      body: parsed.data.body,
      verified: Boolean(purchase),
    })
    .onConflictDoUpdate({
      target: [reviews.productId, reviews.customerId],
      set: {
        rating: parsed.data.rating,
        title: parsed.data.title,
        body: parsed.data.body,
        updatedAt: new Date(),
      },
    })
    .returning();

  const [aggregate] = await db
    .select({ average: sql<number>`coalesce(avg(${reviews.rating}), 0)` })
    .from(reviews)
    .where(eq(reviews.productId, product.id));
  const average = Math.round(Number(aggregate?.average ?? 0) * 10) / 10;

  await db
    .update(products)
    .set({ rating: average, updatedAt: new Date() })
    .where(eq(products.id, product.id));

  const review: ProductReview = {
    id: saved!.id,
    rating: saved!.rating,
    title: saved!.title,
    body: saved!.body,
    author: publicAuthor(sessionUser.name ?? "Buyer"),
    verified: saved!.verified,
    createdAt: saved!.createdAt.toISOString(),
  };

  response.json({ review, rating: average });
  return;
}
