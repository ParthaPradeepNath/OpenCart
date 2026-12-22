import type { ProductReview, SavedAddress } from "@opencart/shared";
import { addressInputSchema, reviewInputSchema } from "@opencart/shared";
import { and, desc, eq, sql } from "drizzle-orm";
import type { FastifyReply, FastifyRequest } from "fastify";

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

export async function getAccount(request: FastifyRequest, reply: FastifyReply) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply.code(401).send({ error: { message: "Not signed in" } });

  const { customer, rows, spend, open } = await loadAccount(sessionUser);
  const wishlist = customer ? await wishlistFor(customer.id) : [];

  return {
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
  };
}

export async function patchAccount(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply.code(401).send({ error: { message: "Not signed in" } });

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
    return reply.code(422).send({ error: { message: "Enter your full name" } });
  }
  if (phone !== undefined && phone.length > 30) {
    return reply
      .code(422)
      .send({ error: { message: "That phone number is too long" } });
  }

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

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

  return {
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
  };
}

export async function postAccountWishlist(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply
      .code(401)
      .send({ error: { message: "Sign in to save favourites" } });

  const parsed = wishlistItemSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return reply.code(422).send({
      error: {
        message: parsed.error.issues[0]?.message ?? "Pick a product to save",
      },
    });
  }
  const productId = parsed.data.productId;

  const [product] = await db
    .select({ id: products.id })
    .from(products)
    .where(eq(products.id, productId))
    .limit(1);
  if (!product)
    return reply
      .code(404)
      .send({ error: { message: "That product is no longer listed" } });

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });
  await db
    .insert(wishlistItems)
    .values({ customerId: customer.id, productId })
    .onConflictDoNothing();

  return { wishlist: await wishlistFor(customer.id) };
}

export async function deleteAccountWishlistProductId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply
      .code(401)
      .send({ error: { message: "Sign in to save favourites" } });

  const productId = (request.params as { productId: string }).productId;
  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });
  await db
    .delete(wishlistItems)
    .where(
      and(
        eq(wishlistItems.customerId, customer.id),
        eq(wishlistItems.productId, productId)
      )
    );

  return { wishlist: await wishlistFor(customer.id) };
}

export async function postAccountWishlistMerge(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply
      .code(401)
      .send({ error: { message: "Sign in to save favourites" } });

  const parsed = wishlistMergeSchema.safeParse(request.body ?? {});
  if (!parsed.success) {
    return reply
      .code(422)
      .send({ error: { message: "Invalid wishlist payload" } });
  }
  const ids = parsed.data.productIds;

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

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
  return {
    wishlist: saved.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    ),
  };
}

export async function getAccountWishlist(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply
      .code(401)
      .send({ error: { message: "Sign in to see favourites" } });
  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });
  const saved = await wishlistFor(customer.id);
  return {
    wishlist: saved.sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime()
    ),
  };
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
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply.code(401).send({ error: { message: "Not signed in" } });

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

  return { items: await addressList(customer.id) };
}

export async function postAccountAddresses(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply.code(401).send({ error: { message: "Not signed in" } });

  const parsed = addressInputSchema.safeParse(request.body ?? {});
  if (!parsed.success)
    return reply.code(422).send({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check the address",
      },
    });

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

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

  return reply.code(201).send({ items: await addressList(customer.id) });
}

export async function patchAccountAddressesId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply.code(401).send({ error: { message: "Not signed in" } });

  const { id } = request.params as { id: string };
  const parsed = addressInputSchema.partial().safeParse(request.body ?? {});
  if (!parsed.success)
    return reply.code(422).send({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check the address",
      },
    });

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

  const existing = await db
    .select({ id: addresses.id })
    .from(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.customerId, customer.id)))
    .limit(1);
  if (!existing[0])
    return reply.code(404).send({ error: { message: "Address not found" } });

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

  return { items: await addressList(customer.id) };
}

export async function deleteAccountAddressesId(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply.code(401).send({ error: { message: "Not signed in" } });

  const { id } = request.params as { id: string };
  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

  const [deleted] = await db
    .delete(addresses)
    .where(and(eq(addresses.id, id), eq(addresses.customerId, customer.id)))
    .returning({ id: addresses.id });
  if (!deleted)
    return reply.code(404).send({ error: { message: "Address not found" } });

  return { items: await addressList(customer.id) };
}

function publicAuthor(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0] ?? "Buyer";
  const last = parts.length > 1 ? parts[parts.length - 1] : undefined;
  return last ? `${first} ${last[0]}.` : first;
}

export async function postAccountReviews(
  request: FastifyRequest,
  reply: FastifyReply
) {
  const sessionUser = request.sessionUser;
  if (!sessionUser)
    return reply
      .code(401)
      .send({ error: { message: "Sign in to write a review" } });

  const parsed = reviewInputSchema.safeParse(request.body ?? {});
  if (!parsed.success)
    return reply.code(422).send({
      error: {
        message: parsed.error.issues[0]?.message ?? "Check your review",
      },
    });

  const [product] = await db
    .select({ id: products.id, name: products.name })
    .from(products)
    .where(eq(products.id, parsed.data.productId))
    .limit(1);
  if (!product)
    return reply
      .code(404)
      .send({ error: { message: "That product is no longer listed" } });

  const customer = await ensureCustomer(sessionUser);
  if (!customer)
    return reply
      .code(500)
      .send({ error: { message: "Couldn’t load your customer record" } });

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

  return { review, rating: average };
}
