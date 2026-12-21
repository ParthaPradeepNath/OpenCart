import { and, desc, eq, sql } from "drizzle-orm";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

import { db } from "../db/client";
import {
  categories,
  customers,
  orderItems,
  orders,
  products,
  user,
  wishlistItems,
} from "../db/schema";
import {
  ensureCustomer,
  loadAccount,
  wishlistFor,
} from "../services/account.service";
import {
  profileUpdateSchema,
  wishlistItemSchema,
  wishlistMergeSchema,
} from "../validators/account";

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
    return reply
      .code(422)
      .send({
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
