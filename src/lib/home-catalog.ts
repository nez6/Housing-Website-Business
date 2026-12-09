// Home catalog layout: rooms hold categories, categories hold shelves.
// Categories and sub-shelves follow the original "Stuff" spreadsheet the catalog was modeled on.

export type CategoryStyle = { emoji: string; color: string };

// color is the category's accent; the UI mixes it with the page surface so it works in light and dark.
const CATEGORY_STYLES: Record<string, CategoryStyle> = {
  "Kitchen": { emoji: "🍳", color: "#a08a72" },
  "Stationary/Art Supplies": { emoji: "✏️", color: "#6f8fb8" },
  "Shirts": { emoji: "👚", color: "#c98a63" },
  "Pants": { emoji: "👖", color: "#5c7fb0" },
  "Technology": { emoji: "💻", color: "#78a05e" },
  "Make Up": { emoji: "💄", color: "#c27aa4" },
  "Undergarments": { emoji: "🧦", color: "#5f9e72" },
  "Camping Equipment": { emoji: "⛺", color: "#c97b4a" },
  "Classes/Hobbies": { emoji: "🎹", color: "#5f9fae" },
  "Shoes": { emoji: "👟", color: "#6a74c4" },
  "Bedroom": { emoji: "🛏️", color: "#c98f5e" },
  "Bathroom": { emoji: "🛁", color: "#a27ab2" },
  "Living Room": { emoji: "🛋️", color: "#b8893a" },
  "Car": { emoji: "🚗", color: "#b36a9c" },
  "Books": { emoji: "📚", color: "#5a80aa" },
  "Toolkits": { emoji: "🧰", color: "#8a8580" },
  "Art": { emoji: "🖼️", color: "#7790b4" },
  "Pet": { emoji: "🐶", color: "#5f98b8" },
};
const FALLBACK_STYLE: CategoryStyle = { emoji: "📦", color: "#8a8580" };
// Categories the user invents borrow the look of the room they sit in.
export const categoryStyle = (category: string, room?: CategoryStyle) => CATEGORY_STYLES[category] ?? room ?? FALLBACK_STYLE;

export const DEFAULT_SHELVES: Record<string, string[]> = {
  "Pants": ["Jeans", "Shorts", "Tights", "Formal Pants"],
  "Undergarments": ["Socks", "Underwear", "Bras"],
  "Car": ["Center Console"],
};

export type Room = { id: string; name: string; emoji: string; color: string; categories: string[] };

export const ROOMS: Room[] = [
  { id: "kitchen", name: "Kitchen", emoji: "🍳", color: "#c9a27a", categories: ["Kitchen"] },
  { id: "closet", name: "Closet", emoji: "👗", color: "#c98aa4", categories: ["Shirts", "Pants", "Undergarments", "Shoes", "Make Up"] },
  { id: "bedroom", name: "Bedroom", emoji: "🛏️", color: "#c99a6e", categories: ["Bedroom", "Books"] },
  { id: "bathroom", name: "Bathroom", emoji: "🛁", color: "#a68ab8", categories: ["Bathroom"] },
  { id: "living", name: "Living Room", emoji: "🛋️", color: "#b8893a", categories: ["Living Room", "Technology"] },
  { id: "studio", name: "Studio", emoji: "🎨", color: "#7f9cc0", categories: ["Stationary/Art Supplies", "Art", "Classes/Hobbies"] },
  { id: "garage", name: "Garage", emoji: "🚗", color: "#7fa585", categories: ["Car", "Toolkits", "Camping Equipment"] },
  { id: "pet", name: "Pet Corner", emoji: "🐾", color: "#6fa2bf", categories: ["Pet"] },
];
export const DEFAULT_CATEGORIES = ROOMS.flatMap(r => r.categories);

export const ITEM_STATUSES = ["keep", "donate", "replace"] as const;

// Default shelves, then the user's own, then any shelf an item already sits on.
export function shelvesFor(category: string, items: { category: string; subcategory: string | null }[], custom: { category: string; name: string }[]) {
  return Array.from(new Set([
    ...(DEFAULT_SHELVES[category] ?? []),
    ...custom.filter(s => s.category === category).map(s => s.name),
    ...items.filter(i => i.category === category && i.subcategory).map(i => i.subcategory as string),
  ]));
}

// Choices offered when adding or editing a room
export const ROOM_EMOJIS = ["🏠", "🍳", "👗", "🛏️", "🛁", "🛋️", "🎨", "🚗", "🐾", "🧸", "💼", "🧺", "🌿", "🏋️", "🎮", "📚", "🍷", "🧰", "📦", "🪴", "🎹", "🚪", "☀️", "❄️"];
export const ROOM_COLORS = ["#b8893a", "#c9a27a", "#c98aa4", "#c99a6e", "#a68ab8", "#7f9cc0", "#7fa585", "#6fa2bf", "#c97b4a", "#8a8580"];

export const parseCategories = (json: string): string[] => {
  try {
    const v = JSON.parse(json);
    return Array.isArray(v) ? v.filter((c): c is string => typeof c === "string") : [];
  } catch {
    return [];
  }
};
