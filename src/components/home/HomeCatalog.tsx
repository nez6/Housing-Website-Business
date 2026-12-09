"use client";

import { createContext, useContext, useEffect, useRef, useState, useTransition } from "react";
import { addCatalogItem, addCatalogShelf, addHomeRoom, addRoomCategory, buyCatalogItem, deleteCatalogItem, deleteHomeRoom, removeRoomCategory, updateCatalogItem, updateHomeRoom } from "@/app/app/home/actions";
import { DEFAULT_CATEGORIES, ITEM_STATUSES, ROOM_COLORS, ROOM_EMOJIS, categoryStyle as baseStyle, shelvesFor, type CategoryStyle } from "@/lib/home-catalog";

export type CatalogEntry = {
  id: string;
  category: string;
  subcategory: string | null;
  name: string;
  type: string;
  status: string;
  price: number | null;
  purchasedOn: string | null;
  notes: string | null;
  receiptName: string | null;
  receiptType: string | null;
  hasReceipt: boolean;
};
export type Shelf = { category: string; name: string };
export type HouseRoom = { id: string; name: string; emoji: string; color: string; categories: string[] };

// Mirrors the limits in src/lib/uploads.ts (that file is server-only).
const RECEIPT_TYPES = "image/jpeg,image/png,image/webp,image/heic,application/pdf";
const RECEIPT_MAX_BYTES = 4 * 1024 * 1024;
const receiptProblem = (file: File | null | undefined) =>
  !file || file.size === 0 ? null
    : !RECEIPT_TYPES.split(",").includes(file.type) ? "Receipts must be a photo (JPG, PNG, WebP, HEIC) or a PDF."
    : file.size > RECEIPT_MAX_BYTES ? "That file is over 4 MB. Try a smaller photo or PDF."
    : null;

const usd = (n: number) => `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
const form = (fields: Record<string, string | Blob | null | undefined>) => {
  const fd = new FormData();
  for (const [k, v] of Object.entries(fields)) if (v != null) fd.append(k, v);
  return fd;
};
// Room look per category, so categories the user invents match their room everywhere
const RoomLooks = createContext<Record<string, CategoryStyle>>({});
const useCategoryStyle = () => {
  const looks = useContext(RoomLooks);
  return (category: string) => baseStyle(category, looks[category]);
};
const tint = (color: string) => ({ "--accent": color }) as React.CSSProperties;

// --- Small pieces ---

function TiltCard({ children, className, style }: { children: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const set = (rx: number, ry: number) => {
    ref.current?.style.setProperty("--rx", `${rx}deg`);
    ref.current?.style.setProperty("--ry", `${ry}deg`);
  };
  return (
    <div
      ref={ref}
      className={`tilt ${className ?? ""}`}
      style={style}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse") return;
        const r = e.currentTarget.getBoundingClientRect();
        set(((e.clientY - r.top) / r.height - 0.5) * -5, ((e.clientX - r.left) / r.width - 0.5) * 5);
      }}
      onPointerLeave={() => set(0, 0)}
    >
      {children}
    </div>
  );
}

function AddChip({ label, onSubmit, suggestions }: { label: string; onSubmit: (value: string) => void; suggestions?: string[] }) {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState("");
  const submit = () => {
    if (value.trim()) onSubmit(value.trim());
    setValue("");
    setOpen(false);
  };
  const listId = suggestions ? `suggest-${label.replace(/\W/g, "")}` : undefined;
  if (!open) return <button type="button" onClick={() => setOpen(true)} className="clay-ghost">+ {label}</button>;
  return (
    <>
    {suggestions && <datalist id={listId}>{suggestions.map(s => <option key={s} value={s} />)}</datalist>}
    <input
      list={listId}
      autoFocus
      value={value}
      onChange={(e) => setValue(e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur(); // onBlur submits, so Enter can't add twice
        if (e.key === "Escape") { setValue(""); setOpen(false); }
      }}
      onBlur={submit}
      placeholder="Type, then Enter"
      className="clay-chip px-3 py-1.5 text-xs w-40 outline-none"
    />
    </>
  );
}

function ItemChip({ item, onOpen, onDelete }: { item: CatalogEntry; onOpen: () => void; onDelete: () => void }) {
  return (
    <div onClick={onOpen} className={`clay-chip clay-pop group cursor-pointer pl-3 pr-1.5 py-1.5 flex items-center gap-1.5 ${item.type === "want" ? "clay-chip-want" : ""}`}>
      {item.type === "want" && <span className="text-[11px]">✨</span>}
      <span className="text-xs font-semibold">{item.name}</span>
      {item.hasReceipt && <span className="text-[11px]" title="Has a receipt">🧾</span>}
      {item.status !== "keep" && (
        <span className={`text-[9px] px-1.5 py-0.5 rounded-full uppercase font-bold ${item.status === "donate" ? "bg-amber-100 text-amber-800" : "bg-rose-50 text-rose-700"}`}>{item.status}</span>
      )}
      <button
        type="button"
        aria-label={`Delete ${item.name}`}
        onClick={(e) => { e.stopPropagation(); onDelete(); }}
        className="w-5 h-5 rounded-full text-[10px] text-stone-400 opacity-0 group-hover:opacity-100 focus:opacity-100 hover:text-rose-500 transition-opacity"
      >
        ✕
      </button>
    </div>
  );
}

// --- Category card ---

type CardProps = {
  category: string;
  items: CatalogEntry[];
  shelves: string[];
  onOpen: (item: CatalogEntry) => void;
  onRemove?: (category: string) => void;
  run: (action: () => Promise<unknown>) => void;
};

function CategoryCard({ category, items, shelves, onOpen, onRemove, run }: CardProps) {
  const [mode, setMode] = useState<"have" | "want">("have");
  const style = useCategoryStyle()(category);
  const mine = items.filter(i => i.category === category);
  const visible = mine.filter(i => i.type === mode);
  const wants = mine.filter(i => i.type === "want").length;

  // The unnamed main shelf is hidden when named shelves exist and nothing sits on it
  const main = visible.filter(i => !i.subcategory || !shelves.includes(i.subcategory));
  const rows = [
    ...(shelves.length === 0 || main.length ? [{ name: null as string | null, items: main }] : []),
    ...shelves.map(name => ({ name: name as string | null, items: visible.filter(i => i.subcategory === name) })),
  ];

  const add = (name: string, subcategory: string | null) =>
    run(() => addCatalogItem(form({ name, category, type: mode, subcategory })));
  const remove = (item: CatalogEntry) => {
    if (confirm(`Delete "${item.name}"${item.hasReceipt ? " and its receipt" : ""}?`)) run(() => deleteCatalogItem(form({ id: item.id })));
  };

  return (
    <TiltCard className="clay-card group/cat p-5" style={tint(style.color)}>
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="clay-bubble w-12 h-12 shrink-0 flex items-center justify-center text-2xl"><span className="clay-emoji">{style.emoji}</span></div>
          <div className="min-w-0">
            <h3 className="font-serif text-lg font-bold leading-tight truncate">{category}</h3>
            <p className="text-[11px] text-stone-500">{mine.length - wants} have · {wants} {wants === 1 ? "wish" : "wishes"}</p>
          </div>
        </div>
        {onRemove && <button type="button" onClick={() => onRemove(category)} title="Remove from this room" aria-label={`Remove ${category} from this room`} className="opacity-0 group-hover/cat:opacity-100 focus:opacity-100 text-stone-400 hover:text-rose-500 text-xs p-1 transition-opacity">✕</button>}
      </div>

      <div className="clay-toggle mb-5" role="tablist">
        {(["have", "want"] as const).map(m => (
          <button key={m} type="button" role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={`flex-1 py-1.5 text-[11px] font-bold rounded-full transition-all ${mode === m ? "clay-chip" : "text-stone-500"}`}>
            {m === "have" ? "🏠 Have" : "✨ Wishlist"}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {rows.map(row => (
          <div key={row.name ?? "__main"}>
            {row.name && <p className="text-[10px] font-bold uppercase tracking-widest mb-2 text-[var(--accent)]">{row.name}</p>}
            <div className="flex flex-wrap items-end gap-2 px-1 pb-1.5 min-h-[34px]">
              {row.items.map(item => <ItemChip key={item.id} item={item} onOpen={() => onOpen(item)} onDelete={() => remove(item)} />)}
              <AddChip label={mode === "have" ? "Add" : "Wish"} onSubmit={(v) => add(v, row.name)} />
            </div>
            <div className="shelf-plank" />
          </div>
        ))}
      </div>

      <div className="mt-4 flex justify-end">
        <AddChip label="Shelf" onSubmit={(name) => run(() => addCatalogShelf(form({ category, name })))} />
      </div>
    </TiltCard>
  );
}

// --- Item detail sheet (edit + receipt) ---

function ItemSheet({ item, shelves, budgetAccess, onClose }: { item: CatalogEntry; shelves: string[]; budgetAccess: boolean; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [removeReceipt, setRemoveReceipt] = useState(false);
  const style = useCategoryStyle()(item.category);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const problem = receiptProblem(fd.get("receipt") as File | null);
    if (problem) return setError(problem);
    fd.set("id", item.id);
    if (removeReceipt) fd.set("removeReceipt", "1");
    start(async () => {
      const res = await updateCatalogItem(fd);
      if (res.error) setError(res.error);
      else onClose();
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <form
        onSubmit={save}
        onClick={(e) => e.stopPropagation()}
        className="clay-card clay-rise w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 space-y-5"
        style={tint(style.color)}
        role="dialog"
        aria-label={`Edit ${item.name}`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="clay-bubble w-12 h-12 shrink-0 flex items-center justify-center text-2xl"><span className="clay-emoji">{style.emoji}</span></div>
            <div className="min-w-0">
              <p className="label !text-[var(--accent)]">{item.category}</p>
              <input name="name" defaultValue={item.name} required className="font-serif text-2xl font-bold bg-transparent w-full outline-none focus:underline decoration-gold/50" />
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="text-stone-400 hover:text-ink text-lg">✕</button>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <label><span className="label block mb-1">List</span>
            <select name="type" defaultValue={item.type} className="field"><option value="have">🏠 Have</option><option value="want">✨ Wishlist</option></select>
          </label>
          <label><span className="label block mb-1">Shelf</span>
            <select name="subcategory" defaultValue={item.subcategory ?? ""} className="field">
              <option value="">Main shelf</option>
              {shelves.map(s => <option key={s}>{s}</option>)}
            </select>
          </label>
          <label><span className="label block mb-1">Status</span>
            <select name="status" defaultValue={item.status} className="field capitalize">{ITEM_STATUSES.map(s => <option key={s} value={s}>{s}</option>)}</select>
          </label>
          <label><span className="label block mb-1">Price ($)</span>
            <input name="price" type="number" min={0} step="any" defaultValue={item.price ?? ""} placeholder="0.00" className="field" />
          </label>
          <label className="col-span-2"><span className="label block mb-1">Purchased on</span>
            <input name="purchasedOn" type="date" defaultValue={item.purchasedOn ?? ""} className="field" />
          </label>
        </div>

        <label className="block"><span className="label block mb-1">Notes &amp; story</span>
          <textarea name="notes" defaultValue={item.notes ?? ""} rows={3} placeholder="Warranty, serial number, where it lives, the story behind it…" className="field resize-none" />
        </label>

        <div className="clay-well p-4 space-y-3">
          <p className="label">🧾 Receipt</p>
          {item.hasReceipt && !removeReceipt ? (
            <div className="flex items-center gap-3">
              {item.receiptType?.startsWith("image/") && item.receiptType !== "image/heic" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/catalog-receipts/${item.id}`} alt="Receipt" className="w-14 h-14 object-cover rounded-xl border border-stone-200" />
              ) : (
                <div className="w-14 h-14 rounded-xl bg-stone-100 flex items-center justify-center text-2xl">📄</div>
              )}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold truncate">{item.receiptName || "Receipt"}</p>
                <div className="flex gap-3 text-xs font-semibold">
                  <a href={`/api/catalog-receipts/${item.id}`} target="_blank" rel="noreferrer" className="text-gold">View</a>
                  <button type="button" onClick={() => setRemoveReceipt(true)} className="text-stone-400 hover:text-rose-500">Remove</button>
                </div>
              </div>
            </div>
          ) : removeReceipt ? (
            <p className="text-xs text-stone-500">The receipt will be removed when you save. <button type="button" onClick={() => setRemoveReceipt(false)} className="text-gold font-semibold">Undo</button></p>
          ) : null}
          <label className="block">
            <span className="text-xs text-stone-500 block mb-1">{item.hasReceipt ? "Replace with a new photo or PDF" : "Add a photo or PDF (4 MB max)"}</span>
            <input name="receipt" type="file" accept={RECEIPT_TYPES} className="field !py-2" onChange={(e) => setError(receiptProblem(e.target.files?.[0]))} />
          </label>
        </div>

        {error && <p className="text-sm text-rose-700 bg-rose-50 rounded-xl px-3 py-2">{error}</p>}

        <div className="flex flex-wrap gap-3 justify-end">
          {budgetAccess && item.type === "want" && item.price ? (
            <button type="button" disabled={pending} onClick={() => start(async () => { await buyCatalogItem(form({ id: item.id })); onClose(); })} className="btn-gold">Bought it · log {usd(item.price)}</button>
          ) : null}
          <button disabled={pending} className="btn">{pending ? "Saving…" : "Save"}</button>
        </div>
      </form>
    </div>
  );
}

// --- Receipt drawer ---

function ReceiptDrawer({ items, categories, onOpen }: { items: CatalogEntry[]; categories: string[]; onOpen: (item: CatalogEntry) => void }) {
  const [adding, setAdding] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const categoryStyle = useCategoryStyle();
  const withReceipts = items.filter(i => i.hasReceipt).sort((a, b) => (b.purchasedOn ?? "").localeCompare(a.purchasedOn ?? ""));
  const total = withReceipts.reduce((s, i) => s + (i.price ?? 0), 0);

  const add = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const file = fd.get("receipt") as File | null;
    if (!file || file.size === 0) return setError("Choose a photo or PDF of the receipt.");
    const problem = receiptProblem(file);
    if (problem) return setError(problem);
    fd.set("type", "have");
    start(async () => {
      const res = await addCatalogItem(fd);
      if (res.error) setError(res.error);
      else { setError(null); setAdding(false); }
    });
  };

  return (
    <section className="clay-house p-6 space-y-5" style={tint("#b8893a")}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h3 className="font-serif text-2xl font-bold flex items-center gap-2"><span className="clay-emoji">🧾</span> Receipt drawer</h3>
          <p className="text-sm text-stone-500">Proof of purchase for returns, warranties and insurance claims.{withReceipts.length > 0 && ` ${withReceipts.length} saved${total ? ` · ${usd(total)} documented` : ""}.`}</p>
        </div>
        {!adding && <button type="button" onClick={() => setAdding(true)} className="btn-gold">+ Add a receipt</button>}
      </div>

      {adding && (
        <form onSubmit={add} className="clay-well p-4 grid sm:grid-cols-2 gap-3">
          <label className="sm:col-span-2"><span className="label block mb-1">What did you buy?</span><input name="name" required placeholder="e.g. Dyson vacuum" className="field" /></label>
          <label><span className="label block mb-1">Category</span><select name="category" className="field">{categories.map(c => <option key={c}>{c}</option>)}</select></label>
          <label><span className="label block mb-1">Price ($)</span><input name="price" type="number" min={0} step="any" placeholder="0.00" className="field" /></label>
          <label><span className="label block mb-1">Purchased on</span><input name="purchasedOn" type="date" defaultValue={new Date().toISOString().slice(0, 10)} className="field" /></label>
          <label><span className="label block mb-1">Receipt photo or PDF</span><input name="receipt" type="file" required accept={RECEIPT_TYPES} className="field !py-2" onChange={(e) => setError(receiptProblem(e.target.files?.[0]))} /></label>
          {error && <p className="sm:col-span-2 text-sm text-rose-700 bg-rose-50 rounded-xl px-3 py-2">{error}</p>}
          <div className="sm:col-span-2 flex justify-end gap-2">
            <button type="button" onClick={() => { setAdding(false); setError(null); }} className="btn-ghost">Cancel</button>
            <button disabled={pending} className="btn">{pending ? "Saving…" : "Save receipt"}</button>
          </div>
        </form>
      )}

      {withReceipts.length ? (
        <ul className="grid sm:grid-cols-2 gap-3">
          {withReceipts.map(i => {
            const s = categoryStyle(i.category);
            return (
              <li key={i.id} style={tint(s.color)}>
                <button type="button" onClick={() => onOpen(i)} className="clay-chip w-full !rounded-2xl p-3 flex items-center gap-3 text-left">
                  <span className="clay-bubble w-10 h-10 shrink-0 flex items-center justify-center text-lg">{s.emoji}</span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm font-semibold truncate">{i.name}</span>
                    <span className="block text-[11px] text-stone-500 truncate">{i.category}{i.purchasedOn && ` · ${i.purchasedOn}`}</span>
                  </span>
                  {i.price != null && <span className="text-sm font-semibold">{usd(i.price)}</span>}
                </button>
              </li>
            );
          })}
        </ul>
      ) : !adding && (
        <p className="text-sm text-stone-400">No receipts yet. Add one here, or open any item and attach its receipt.</p>
      )}
    </section>
  );
}

// --- Room dialog (add / edit a section of the house) ---

function RoomDialog({ room, onClose, run }: { room: HouseRoom | null; onClose: () => void; run: (action: () => Promise<unknown>) => void }) {
  const [name, setName] = useState(room?.name ?? "");
  const [emoji, setEmoji] = useState(room?.emoji ?? "🏠");
  const [color, setColor] = useState(room?.color ?? ROOM_COLORS[0]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const save = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    const fd = form({ id: room?.id, name: name.trim(), emoji, color });
    run(() => (room ? updateHomeRoom(fd) : addHomeRoom(fd)));
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-black/40 backdrop-blur-sm" onClick={onClose}>
      <form onSubmit={save} onClick={(e) => e.stopPropagation()} className="clay-card clay-rise w-full max-w-md p-6 space-y-5" style={tint(color)} role="dialog" aria-label={room ? `Edit ${room.name}` : "Add a room"}>
        <div className="flex items-center justify-between">
          <h3 className="font-serif text-2xl font-bold">{room ? "Edit room" : "Add a room"}</h3>
          <button type="button" onClick={onClose} aria-label="Close" className="text-stone-400 hover:text-ink text-lg">✕</button>
        </div>

        <div className="flex justify-center">
          <div className="clay-tile pointer-events-none w-32" style={tint(color)}>
            <span className="clay-emoji text-4xl">{emoji}</span>
            <span className="text-xs font-bold text-center truncate max-w-full">{name || "New room"}</span>
          </div>
        </div>

        <label className="block"><span className="label block mb-1">Name</span>
          <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={40} required placeholder="e.g. Nursery, Home office, Patio" className="field" />
        </label>

        <div>
          <span className="label block mb-2">Icon</span>
          <div className="grid grid-cols-8 gap-1.5">
            {ROOM_EMOJIS.map(e => (
              <button key={e} type="button" onClick={() => setEmoji(e)} aria-pressed={emoji === e} className={`h-9 rounded-xl text-lg transition-transform hover:scale-110 ${emoji === e ? "clay-chip" : ""}`}>{e}</button>
            ))}
          </div>
        </div>

        <div>
          <span className="label block mb-2">Color</span>
          <div className="flex flex-wrap gap-2">
            {ROOM_COLORS.map(c => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={color === c} className={`w-8 h-8 rounded-full transition-transform hover:scale-110 ${color === c ? "ring-2 ring-offset-2 ring-gold" : ""}`} style={{ background: c }} />
            ))}
          </div>
        </div>

        <div className="flex justify-end gap-2">
          <button type="button" onClick={onClose} className="btn-ghost">Cancel</button>
          <button className="btn">{room ? "Save" : "Add room"}</button>
        </div>
      </form>
    </div>
  );
}

// --- Catalog ---

const STORAGE_ID = "storage";

export function HomeCatalog({ items, shelves, rooms, budgetAccess }: { items: CatalogEntry[]; shelves: Shelf[]; rooms: HouseRoom[]; budgetAccess: boolean }) {
  const [roomId, setRoomId] = useState("all");
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState<HouseRoom | "new" | null>(null);
  const [pending, start] = useTransition();
  const run = (action: () => Promise<unknown>) => start(async () => { await action(); });

  // Categories that still hold items but no longer sit in any room collect in Storage, so nothing gets lost
  const placed = new Set(rooms.flatMap(r => r.categories));
  const orphaned = Array.from(new Set(items.map(i => i.category))).filter(c => !placed.has(c));
  const allRooms: HouseRoom[] = [...rooms, ...(orphaned.length ? [{ id: STORAGE_ID, name: "Storage", emoji: "📦", color: "#8a8580", categories: orphaned }] : [])];
  const categories = allRooms.flatMap(r => r.categories);
  const looks = Object.fromEntries(allRooms.flatMap(r => r.categories.map(c => [c, { emoji: r.emoji, color: r.color }])));
  const suggestions = DEFAULT_CATEGORIES.filter(c => !placed.has(c));

  const current = roomId === "all" ? null : allRooms.find(r => r.id === roomId);
  const missing = roomId !== "all" && !current;
  useEffect(() => { if (missing) setRoomId("all"); }, [missing]); // the selected room was removed
  const shown = current ? [current] : allRooms;
  const countFor = (cats: string[]) => items.filter(i => cats.includes(i.category)).length;
  const open = items.find(i => i.id === openId) ?? null;

  const removeRoom = (room: HouseRoom) => {
    const n = countFor(room.categories);
    if (!confirm(`Remove "${room.name}" from your house?${n ? ` Its ${n} ${n === 1 ? "item stays" : "items stay"} safe and ${n === 1 ? "moves" : "move"} to Storage.` : ""}`)) return;
    run(() => deleteHomeRoom(form({ id: room.id })));
  };
  const removeCategory = (room: HouseRoom, category: string) => {
    const n = countFor([category]);
    if (!confirm(`Remove ${category} from ${room.name}?${n ? ` Its ${n} ${n === 1 ? "item stays" : "items stay"} safe in Storage.` : ""}`)) return;
    run(() => removeRoomCategory(form({ roomId: room.id, category })));
  };

  return (
    <RoomLooks.Provider value={looks}>
    <div className={`space-y-10 transition-opacity ${pending ? "opacity-80" : ""}`}>
      <div className="clay-house p-5 sm:p-6" style={tint("#b8893a")}>
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-5">
          <h3 className="font-serif text-2xl font-bold">Our little house</h3>
          <p className="text-xs text-stone-500">{rooms.length} {rooms.length === 1 ? "room" : "rooms"} · {items.length} {items.length === 1 ? "thing" : "things"} inside</p>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-3">
          {[{ id: "all", name: "Whole house", emoji: "🏡", color: "#b8893a", categories }, ...allRooms].map(room => (
            <button key={room.id} type="button" onClick={() => setRoomId(room.id)} aria-pressed={roomId === room.id} className={`clay-tile ${roomId === room.id ? "clay-tile-active" : ""}`} style={tint(room.color)}>
              <span className="clay-emoji text-3xl">{room.emoji}</span>
              <span className="text-[11px] font-bold leading-tight text-center">{room.name}</span>
              <span className="text-[10px] text-stone-500">{countFor(room.categories)}</span>
            </button>
          ))}
          <button type="button" onClick={() => setEditing("new")} className="clay-tile-new" style={tint("#b8893a")}>
            <span className="text-2xl">＋</span>
            <span className="text-[11px] font-bold">Add a room</span>
          </button>
        </div>
      </div>

      {shown.map(room => {
        const editable = room.id !== STORAGE_ID;
        return (
          <section key={room.id} style={tint(room.color)}>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mb-4">
              <h3 className="label flex items-center gap-2 !text-xs"><span className="clay-emoji text-xl">{room.emoji}</span>{room.name}</h3>
              {editable ? (
                <span className="flex gap-3 text-[11px] font-semibold">
                  <button type="button" onClick={() => setEditing(room)} className="text-stone-400 hover:text-gold">Edit</button>
                  <button type="button" onClick={() => removeRoom(room)} className="text-stone-400 hover:text-rose-500">Remove room</button>
                </span>
              ) : (
                <span className="text-[11px] text-stone-400">Items from removed rooms and categories. Add a category to a room to move it there.</span>
              )}
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 items-start">
              {room.categories.map(c => (
                <CategoryCard
                  key={c}
                  category={c}
                  items={items}
                  shelves={shelvesFor(c, items, shelves)}
                  onOpen={(i) => setOpenId(i.id)}
                  onRemove={editable ? (cat) => removeCategory(room, cat) : undefined}
                  run={run}
                />
              ))}
              {editable && (
                <div className="clay-slot flex flex-col items-center justify-center gap-2 p-6 min-h-[140px]">
                  <p className="text-xs text-stone-500">{room.categories.length ? "Add another category" : `What lives in the ${room.name.toLowerCase()}?`}</p>
                  <AddChip label="Category" suggestions={suggestions} onSubmit={(category) => run(() => addRoomCategory(form({ roomId: room.id, category })))} />
                </div>
              )}
            </div>
          </section>
        );
      })}

      {rooms.length === 0 && (
        <div className="clay-slot p-10 text-center space-y-3" style={tint("#b8893a")}>
          <p className="font-serif text-xl font-bold">Your house is empty</p>
          <p className="text-sm text-stone-500">Add a room to start organizing your things.</p>
          <button type="button" onClick={() => setEditing("new")} className="btn-gold">+ Add a room</button>
        </div>
      )}

      <ReceiptDrawer items={items} categories={categories.length ? categories : DEFAULT_CATEGORIES} onOpen={(i) => setOpenId(i.id)} />

      {open && <ItemSheet key={open.id} item={open} shelves={shelvesFor(open.category, items, shelves)} budgetAccess={budgetAccess} onClose={() => setOpenId(null)} />}
      {editing && <RoomDialog room={editing === "new" ? null : editing} onClose={() => setEditing(null)} run={run} />}
    </div>
    </RoomLooks.Provider>
  );
}
