// The product is organized into two paths. Each step names what it needs (an access rule) and how to tell it's done.
export type PathKey = "renter" | "owner";
export type Need = "budget" | "renter" | "markets" | "house" | "business" | "home" | "course" | "paperwork" | "free";

export type PathStep = {
  key: string;
  title: string;
  body: string;
  links: { label: string; href: string }[];
  need: Need;
};

export type PathDef = { key: PathKey; label: string; short: string; who: string; goal: string; hub: string; steps: PathStep[] };

export const PATHS: Record<PathKey, PathDef> = {
  renter: {
    key: "renter",
    label: "Renter to Homeowner",
    short: "Rent → Own",
    who: "I rent today and want to buy my first home.",
    goal: "Save your down payment faster, choose where to live, and buy your first home.",
    hub: "/app/renter",
    steps: [
      { key: "r0", title: "Free value test", body: "Score what you value, see where your rate likely lands, and find government programs that could help.", links: [{ label: "Take the free test", href: "/free-test" }], need: "free" },
      { key: "r1", title: "Set your plan", body: "Your income, goals, how much to save, and your definition of ready.", links: [{ label: "Open your plan", href: "/app/budget/plan" }, { label: "Budget tracker", href: "/app/budget" }], need: "budget" },
      { key: "r2", title: "Dream vision and goal homes", body: "Write the life you're building, and add the homes you want with the cost of each.", links: [{ label: "Dream vision", href: "/app/renter/vision" }, { label: "Goal homes", href: "/app/renter/homes" }], need: "renter" },
      { key: "r3", title: "House hack your rental", body: "Rent out a room the right way to cut your housing cost and save faster.", links: [{ label: "Sublease manager", href: "/app/renter/subleases" }, { label: "Renter Playbook", href: "/app/playbook" }], need: "renter" },
      { key: "r4", title: "Choose your place", body: "Use live data and the decision matrix to pick where to buy.", links: [{ label: "Market Analytics", href: "/app/markets" }, { label: "Decision matrix", href: "/app/house/matrix" }], need: "markets" },
      { key: "r5", title: "Buy your home", body: "From first offer to closing day, with the buying course alongside.", links: [{ label: "Get The House", href: "/app/house" }, { label: "Course: buy in 6 months", href: "/app/course/month-1" }], need: "house" },
    ],
  },
  owner: {
    key: "owner",
    label: "Homeowner to House Hacker",
    short: "Own → House Hack",
    who: "I own a home and want it to pay me back.",
    goal: "Get renters in, keep the numbers clean, and run your home like a small business.",
    hub: "/app/owner",
    steps: [
      { key: "o0", title: "Free value test", body: "Same free test as Path 1: score what matters, check your rate, and see what government support could offset your costs.", links: [{ label: "Take the free test", href: "/free-test" }], need: "free" },
      { key: "o1", title: "Get the space rent-ready", body: "Make the unit legal, safe and ready to show.", links: [{ label: "Course: Month 7", href: "/app/course/month-7" }], need: "course" },
      { key: "o2", title: "Find and choose your renter", body: "Price it, list it, screen with written criteria, and sign a lease that fits your state.", links: [{ label: "Course: Months 8–10", href: "/app/course/month-8" }, { label: "Lease and screening templates", href: "/app/templates" }], need: "paperwork" },
      { key: "o3", title: "Track the money", body: "Log rent, costs and receipts, and get your tax worksheet built for you.", links: [{ label: "House Hacking Business", href: "/app/business" }], need: "business" },
      { key: "o4", title: "Run the home", body: "Chores, maintenance and a room-by-room catalog, so the home and the rental stay in shape.", links: [{ label: "Home Manager", href: "/app/home" }], need: "home" },
      { key: "o5", title: "Grow", body: "Compare your plan to real results, and decide your next move.", links: [{ label: "Course: Month 12", href: "/app/course/month-12" }], need: "course" },
    ],
  },
};

export const isPathKey = (v: unknown): v is PathKey => v === "renter" || v === "owner";

// Where to send someone who does not yet have access to a step.
export const unlockHref = (need: Need) =>
  need === "course" ? "/app/course" : need === "renter" || need === "paperwork" ? "/app/renter" : need === "free" ? "/app" : `/app?locked=${need}`;
