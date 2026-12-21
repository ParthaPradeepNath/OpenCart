export { Eye } from "@keyline-icons/react/duotone/icons/eye";
export { EyeOff } from "@keyline-icons/react/duotone/icons/eye-off";
export { Lock } from "@keyline-icons/react/duotone/icons/lock";
export { LogIn } from "@keyline-icons/react/duotone/icons/log-in";
export { Mail } from "@keyline-icons/react/duotone/icons/mail";
export { ShoppingBag } from "@keyline-icons/react/duotone/icons/shopping-bag";
export { Store } from "@keyline-icons/react/duotone/icons/store";
export { User } from "@keyline-icons/react/duotone/icons/user";
export { UserPlus } from "@keyline-icons/react/duotone/icons/user-plus";

import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement>;

function base({ strokeWidth = 1.6, ...props }: IconProps) {
  return {
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    ...props,
  };
}

export const Bag = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M6 8h12l-1 12H7L6 8Z" />
    <path d="M9 8V6a3 3 0 0 1 6 0v2" />
  </svg>
);

export const Search = (props: IconProps) => (
  <svg {...base(props)}>
    <circle cx="11" cy="11" r="6.5" />
    <path d="m16 16 4 4" />
  </svg>
);

export const ArrowRight = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4 12h15" />
    <path d="m13 6 6 6-6 6" />
  </svg>
);

export const ArrowUpRight = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M7 17 17 7" />
    <path d="M8 7h9v9" />
  </svg>
);

export const Plus = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 5v14M5 12h14" />
  </svg>
);

export const Minus = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M5 12h14" />
  </svg>
);

export const X = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="m6 6 12 12M18 6 6 18" />
  </svg>
);

export const Star = ({ filled = true, ...props }: IconProps & { filled?: boolean }) => (
  <svg {...base({ ...props, strokeWidth: 1.4 })} fill={filled ? "currentColor" : "none"}>
    <path d="m12 4.5 2.3 4.8 5.2.7-3.8 3.7.9 5.2-4.6-2.5-4.6 2.5.9-5.2L4.5 10l5.2-.7L12 4.5Z" />
  </svg>
);

export const Check = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="m5 12.5 4.5 4.5L19 7" />
  </svg>
);

export const Truck = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M3 7h10v9H3z" />
    <path d="M13 10h4l3 3v3h-7z" />
    <circle cx="7" cy="18" r="1.6" />
    <circle cx="17" cy="18" r="1.6" />
  </svg>
);

export const Shield = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 3.5 19 6v6c0 4-3 6.7-7 8.5-4-1.8-7-4.5-7-8.5V6l7-2.5Z" />
    <path d="m9 12 2 2 4-4" />
  </svg>
);

export const Rotate = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4.5 8A8 8 0 1 1 4 14" />
    <path d="M4 4v4.5h4.5" />
  </svg>
);

export const Sparkle = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M12 3.5c.7 3.8 1.8 5 5.7 5.7-3.9.7-5 1.9-5.7 5.8-.7-3.9-1.8-5.1-5.7-5.8C10.2 8.5 11.3 7.3 12 3.5Z" />
    <path d="M18.5 15c.3 1.6.8 2.1 2.5 2.5-1.7.3-2.2.9-2.5 2.5-.3-1.6-.8-2.2-2.5-2.5 1.7-.4 2.2-.9 2.5-2.5Z" />
  </svg>
);

export const Headphones = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4.5 14v-2a7.5 7.5 0 0 1 15 0v2" />
    <rect x="3.5" y="13.5" width="4" height="6.5" rx="2" />
    <rect x="16.5" y="13.5" width="4" height="6.5" rx="2" />
  </svg>
);

export const Watch = (props: IconProps) => (
  <svg {...base(props)}>
    <rect x="7" y="7" width="10" height="10" rx="3" />
    <path d="M9.5 7 9 3h6l-.5 4M9.5 17 9 21h6l-.5-4" />
    <path d="M12 10.5V12l1.2.8" />
  </svg>
);

export const Phone = (props: IconProps) => (
  <svg {...base(props)}>
    <rect x="7" y="3" width="10" height="18" rx="2.5" />
    <path d="M10.5 18h3" />
  </svg>
);

export const Laptop = (props: IconProps) => (
  <svg {...base(props)}>
    <rect x="5" y="5.5" width="14" height="9.5" rx="1.5" />
    <path d="M3 18.5h18" />
  </svg>
);

export const Gamepad = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M7.5 7h9a4 4 0 0 1 3.9 3.2l.6 4a3 3 0 0 1-5.4 2.3L14.8 15H9.2l-1.8 1.5A3 3 0 0 1 3 14.2l.6-4A4 4 0 0 1 7.5 7Z" />
    <path d="M7.5 11v2M6.5 12h2M15.5 11.4h.01M17.3 13h.01" />
  </svg>
);

export const Lamp = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M9 4h6l3 7H6l3-7Z" />
    <path d="M12 11v7M8.5 20h7" />
  </svg>
);

export const Quote = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M9.5 6.5C6.5 8 5 10.3 5 13.2c0 2.4 1.3 4.3 3.4 4.3 1.8 0 3.1-1.3 3.1-3.1 0-1.7-1.2-3-2.9-3-.2 0-.4 0-.6.1.3-1.6 1.3-2.9 2.9-3.9" />
    <path d="M18.5 6.5C15.5 8 14 10.3 14 13.2c0 2.4 1.3 4.3 3.4 4.3 1.8 0 3.1-1.3 3.1-3.1 0-1.7-1.2-3-2.9-3-.2 0-.4 0-.6.1.3-1.6 1.3-2.9 2.9-3.9" />
  </svg>
);

export const Menu = (props: IconProps) => (
  <svg {...base(props)}>
    <path d="M4 7h16M4 12h16M4 17h16" />
  </svg>
);
