export type ShippingChoice = "standard" | "express";

export type AppliedCoupon = {
  code: string;
  discountCents: number;
  freeShipping: boolean;
};
