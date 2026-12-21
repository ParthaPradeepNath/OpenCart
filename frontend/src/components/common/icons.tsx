import type { SVGProps } from "react";

import { Star as StarOutline } from "@keyline-icons/react/duotone/icons/star";
import { Star as StarFilled } from "@keyline-icons/react/fill/icons/star";

export { Eye } from "@keyline-icons/react/duotone/icons/eye";
export { EyeOff } from "@keyline-icons/react/duotone/icons/eye-off";
export { Lock } from "@keyline-icons/react/duotone/icons/lock";
export { LogIn } from "@keyline-icons/react/duotone/icons/log-in";
export { Mail } from "@keyline-icons/react/duotone/icons/mail";
export { Store } from "@keyline-icons/react/duotone/icons/store";
export { User } from "@keyline-icons/react/duotone/icons/user";
export { UserPlus } from "@keyline-icons/react/duotone/icons/user-plus";

export { ShoppingBag } from "@keyline-icons/react/duotone/icons/shopping-bag";
export { ShoppingBag as Bag } from "@keyline-icons/react/duotone/icons/shopping-bag";
export { Search } from "@keyline-icons/react/duotone/icons/search";
export { ArrowLeft } from "@keyline-icons/react/duotone/icons/arrow-left";
export { ArrowRight } from "@keyline-icons/react/duotone/icons/arrow-right";
export { ArrowUpRight } from "@keyline-icons/react/duotone/icons/arrow-up-right";
export { ChevronDown } from "@keyline-icons/react/duotone/icons/chevron-down";
export { ChevronRight } from "@keyline-icons/react/duotone/icons/chevron-right";
export { Plus } from "@keyline-icons/react/duotone/icons/plus";
export { Minus } from "@keyline-icons/react/duotone/icons/minus";
export { X } from "@keyline-icons/react/duotone/icons/x";
export { Check } from "@keyline-icons/react/duotone/icons/check";
export { Menu } from "@keyline-icons/react/duotone/icons/menu";
export { Filter } from "@keyline-icons/react/duotone/icons/filter";
export { Truck } from "@keyline-icons/react/duotone/icons/truck";
export { ShieldCheck as Shield } from "@keyline-icons/react/duotone/icons/shield-check";
export { RotateCcw as Rotate } from "@keyline-icons/react/duotone/icons/rotate-ccw";
export { Sparkle } from "@keyline-icons/react/duotone/icons/sparkle";
export { SunMedium as Sun } from "@keyline-icons/react/duotone/icons/sun-medium";
export { CircleMoon as Moon } from "@keyline-icons/react/duotone/icons/circle-moon";
export { Sparkles } from "@keyline-icons/react/duotone/icons/sparkles";
export { Quote } from "@keyline-icons/react/duotone/icons/quote";
export { MapPin } from "@keyline-icons/react/duotone/icons/map-pin";
export { CreditCard } from "@keyline-icons/react/duotone/icons/credit-card";
export { Banknote } from "@keyline-icons/react/duotone/icons/banknote";
export { Package } from "@keyline-icons/react/duotone/icons/package";
export { Receipt } from "@keyline-icons/react/duotone/icons/receipt";
export { Clock } from "@keyline-icons/react/duotone/icons/clock";
export { Printer } from "@keyline-icons/react/duotone/icons/printer";

export { Headphones } from "@keyline-icons/react/duotone/icons/headphones";
export { Watch } from "@keyline-icons/react/duotone/icons/watch";
export { Smartphone as Phone } from "@keyline-icons/react/duotone/icons/smartphone";
export { Laptop } from "@keyline-icons/react/duotone/icons/laptop";
export { Gamepad } from "@keyline-icons/react/duotone/icons/gamepad";
export { Lamp } from "@keyline-icons/react/duotone/icons/lamp";

export const Star = ({
  filled = true,
  ...props
}: SVGProps<SVGSVGElement> & { filled?: boolean }) =>
  filled ? <StarFilled {...props} /> : <StarOutline {...props} />;

export { Tag } from "@keyline-icons/react/duotone/icons/tag";
export { Heart as HeartOutline } from "@keyline-icons/react/duotone/icons/heart";
export { Heart as HeartFilled } from "@keyline-icons/react/fill/icons/heart";

export { Bell } from "@keyline-icons/react/duotone/icons/bell";
export { Settings } from "@keyline-icons/react/duotone/icons/settings";

export { LogOut } from "@keyline-icons/react/duotone/icons/log-out";
