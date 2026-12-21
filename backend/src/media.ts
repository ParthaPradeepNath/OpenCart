const unsplash = (
  id: string,
  options?: {
    crop?: "top" | "bottom" | "left" | "right";
    width?: number;
    height?: number;
  }
) => {
  const width = options?.width ?? 900;
  const height = options?.height ?? 1125;
  const crop = options?.crop ? `&crop=${options.crop}` : "";
  return `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${width}&h=${height}&q=75${crop}`;
};

const burst = (slug: string, width = 900) =>
  `https://burst.shopifycdn.com/photos/${slug}.jpg?width=${width}&format=pjpg`;

const IMAGES: Record<string, string> = {
  "hybrid-active-noise-cancelling-headphones": unsplash(
    "1505740420928-5e560c06d30e"
  ),
  "studio-reference-over-ear-monitors": unsplash("1546435770-a3e426bf472b"),
  "true-wireless-earbuds-pro": burst(
    "black-wireless-bluetooth-earbuds-on-white-background"
  ),
  "portable-bluetooth-speaker-mini": burst("trendy-bluetooth-speaker"),
  "bookshelf-speakers-pair": unsplash("1545454675-3531b543be5d"),
  "usb-c-desk-microphone": unsplash("1590602847861-f357a9332bbc"),
  "bone-conduction-sport-headset": burst(
    "hands-hold-wireless-headphones-in-a-case"
  ),
  "hi-res-audio-dac": burst("wooden-table-with-wireless-earphones"),

  "14-inch-ultrabook-32gb": unsplash("1496181133206-80ce9b88a853"),
  "4k-monitor-27-inch": unsplash("1527443224154-c4a3942d3acf"),
  "mechanical-keyboard-tkl": unsplash("1618384887929-16ec33fab9ef"),
  "mechanical-gaming-mouse": unsplash("1615663245857-ac93bb7c39e7"),
  "ergonomic-vertical-mouse": unsplash("1527814050087-3793815479db"),
  "laptop-stand-aluminium": burst("front-facing-view-of-minimal-desk-setup"),
  "usb-c-docking-station": burst("angled-view-of-clean-desk-and-chair-setup"),
  "webcam-1080p-pro": burst("team-working-together-with-laptops"),
  "portable-ssd-2tb": burst("desk-with-some-black-gadgets-in-focus"),

  "playstation-dualsense-edge": burst("video-game-controller-front"),
  "xbox-wireless-gaming-controller": burst(
    "gaming-controller-against-a-black-background"
  ),
  "console-charging-dock": burst("game-console-controller-illuminated"),
  "streaming-capture-card": burst("video-game-controller-buttons"),
  "gaming-headset-7-1": unsplash("1583394838336-acd977736f90"),

  "smart-desk-lamp": unsplash("1507473885765-e6ed057f782c"),
  "ceramic-pour-over-coffee-set": unsplash("1495474472287-4d71bcdd2085"),
  "cast-iron-skillet-12-inch": burst(
    "flatlay-iron-skillet-with-meat-and-other-food"
  ),
  "linen-bedding-bundle": unsplash("1522771739844-6a9f6d5f14af"),
  "air-purifier-compact": unsplash("1505693416388-ac5ce068fe85"),
  "walnut-monitor-riser": unsplash("1497366811353-6870744d04b2", {
    crop: "bottom",
  }),

  "samsung-galaxy-s25-ultra": unsplash("1511707171634-5f897ff02aa9"),
  "foldable-phone-case": burst(
    "blue-phone-case-and-eyeglasses-on-wooden-table"
  ),
  "magsafe-wireless-charger": burst("white-phone-charger-on-yellow"),
  "usb-c-fast-charger-65w": burst("iphone-charging-cable-macbook"),
  "tablet-air-11-inch": unsplash("1544244015-0df4b3ffc6b0"),
  "stylus-pen-pro": burst("an-tablet-and-stylus-laying-on-a-white-surface"),

  "titanium-smartwatch-series-9": unsplash("1523275335684-37898b6baf30"),
  "gps-running-watch": unsplash("1546868871-7041f2a55e12"),
  "fitness-tracker-band-4": unsplash("1434493789847-2f02dc6ca35d"),
  "heart-rate-chest-strap": unsplash("1434493789847-2f02dc6ca35d", {
    crop: "top",
  }),
  "sleep-tracking-ring": burst("close-up-of-a-hand-with-a-ring-on-it"),
  "smart-glasses-lite": unsplash("1511499767150-a48a237f0083"),
};

const CATEGORY_COVERS: Record<string, string> = {
  audio: unsplash("1505740420928-5e560c06d30e", { width: 800, height: 600 }),
  wearables: unsplash("1523275335684-37898b6baf30", {
    width: 800,
    height: 600,
  }),
  "phones-tablets": unsplash("1511707171634-5f897ff02aa9", {
    width: 800,
    height: 600,
  }),
  computing: unsplash("1496181133206-80ce9b88a853", {
    width: 800,
    height: 600,
  }),
  gaming: unsplash("1606144042614-b2417e99c4e3", { width: 800, height: 600 }),
  "home-living": unsplash("1507473885765-e6ed057f782c", {
    width: 800,
    height: 600,
  }),
};

export function productImage(slug: string) {
  return IMAGES[slug] ?? null;
}

export function categoryCover(slug: string) {
  return CATEGORY_COVERS[slug] ?? null;
}

export const productImages = IMAGES;
export const categoryCovers = CATEGORY_COVERS;
