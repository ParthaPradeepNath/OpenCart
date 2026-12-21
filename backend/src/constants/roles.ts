export const STAFF_ROLES = ["owner", "admin", "support"] as const;
export const ROLE_RANK: Record<string, number> = {
  support: 1,
  admin: 2,
  owner: 3,
};
export const BUYER_ROLE = "customer";
