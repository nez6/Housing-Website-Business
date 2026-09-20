export const PRODUCTS = {
  house: {
    name: "Get The House",
    price: 29, // USD per month. Must match the Stripe Price in the env var below.
    tagline: "A step-by-step pipeline from first offer to closing day, without the guesswork.",
    path: "/app/house",
    priceEnv: "STRIPE_PRICE_HOUSE",
  },
  home: {
    name: "Home Manager",
    price: 9, // USD per month. Must match the Stripe Price in the env var below.
    tagline: "Chores, maintenance and a room-by-room catalog so your new home runs itself.",
    path: "/app/home",
    priceEnv: "STRIPE_PRICE_HOME",
  },
  budget: {
    name: "Budget Planner",
    price: 9, // USD per month. Must match the Stripe Price in the env var below.
    tagline: "Income, spending limits and savings in one calm view.",
    path: "/app/budget",
    priceEnv: "STRIPE_PRICE_BUDGET",
  },
  markets: {
    name: "Market Analytics",
    price: 19, // USD per month. Must match the Stripe Price in the env var below.
    tagline: "Live Federal Reserve data on the economy, your finances and the best states to buy or invest in.",
    path: "/app/markets",
    priceEnv: "STRIPE_PRICE_MARKETS",
  },
  business: {
    name: "House Hacking Business",
    price: 24, // USD per month. Must match the Stripe Price in the env var below.
    tagline: "Track the true cost of your home, keep every receipt, and get your rental tax sheet built for you.",
    path: "/app/business",
    priceEnv: "STRIPE_PRICE_BUSINESS",
  },
} as const;

export type ProductKey = keyof typeof PRODUCTS;
export const PRODUCT_KEYS = Object.keys(PRODUCTS) as ProductKey[];
export const isProduct = (v: unknown): v is ProductKey => typeof v === "string" && v in PRODUCTS;

export const priceLabel = (k: ProductKey) => `$${PRODUCTS[k].price}`;

// The course is a separate subscription, not one of the five tools, so it stays out of PRODUCTS
// (which drives the tool grid, landing journey and the "five tools cost $X" math).
// The Subscription table stores it with product = "course".
export const COURSE_PLAN = {
  name: "The Course",
  price: 125, // USD per month. Must match the Stripe Price in the env var below.
  tagline: "Buy your house in 6 months, then get renters in 6 months. Twelve monthly lessons, cancel anytime.",
  path: "/app/course",
  priceEnv: "STRIPE_PRICE_COURSE",
} as const;
export const COURSE_KEY = "course";

// Renter to Homeowner: a separate monthly program (Budget tracker + Dream Vision + Goal Homes + Sublease Manager).
// Like the course it stays out of PRODUCTS. Stored in the Subscription table with product = "renter".
export const RENTER_PLAN = {
  name: "Renter to Homeowner",
  price: 19, // USD per month. Must match the Stripe Price in the env var below.
  tagline: "Save your down payment while you rent: a budget plan, your dream vision, goal homes, and a manager for the rooms you sublet.",
  path: "/app/renter",
  priceEnv: "STRIPE_PRICE_RENTER",
} as const;
export const RENTER_KEY = "renter";
