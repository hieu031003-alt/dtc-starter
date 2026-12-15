export type Choice = { id: string; name: string }
export type Option = { id: string; title: string; value: string }
export type Variant = {
  id: string; title: string; price: number | null; originalPrice: number | null;
  currency: string; available: boolean; options: Option[]; image: string | null
}
export type Product = {
  id: string; handle: string; title: string; description: string; image: string | null;
  images: string[]; categories: Choice[]; collection: Choice | null;
  createdAt: string; variants: Variant[]
}
export type Sort = "newest" | "price-asc" | "price-desc" | "title" | "featured"
export type Filters = {
  q: string; categories: string[]; collections: string[]; sizes: string[]; colors: string[];
  min: string; max: string; sale: boolean; available: boolean; saved: boolean; sort: Sort
}
export const defaults: Filters = { q: "", categories: [], collections: [], sizes: [], colors: [], min: "", max: "", sale: false, available: false, saved: false, sort: "featured" }
export const sorts: Sort[] = ["featured", "newest", "price-asc", "price-desc", "title"]
export function initialFilters(query: Record<string, string | string[] | undefined>): Filters {
  const first = (v: string | string[] | undefined) => Array.isArray(v) ? (v[0] || "") : (v || "")
  const list = (v: string | string[] | undefined) => Array.isArray(v) ? v.filter(Boolean) : v ? [v] : []
  const sort = first(query.sort) as Sort
  return { ...defaults, q: first(query.q), categories: list(query.category), collections: list(query.collection), sizes: list(query.size), colors: list(query.color), min: first(query.min), max: first(query.max), sale: first(query.sale) === "1", available: first(query.available) === "1", saved: first(query.saved) === "1", sort: sorts.includes(sort) ? sort : "featured" }
}
export function safeImage(value: unknown): string | null {
  if (typeof value !== "string" || !value) return null
  if (value.startsWith("/") && !value.startsWith("//")) return value
  try { const u = new URL(value); return u.protocol === "http:" || u.protocol === "https:" ? value : null } catch { return null }
}
export function money(amount: number | null, currency: string) {
  if (amount === null) return "Price unavailable"
  try { return new Intl.NumberFormat("en", { style: "currency", currency: currency.toUpperCase() }).format(amount) }
  catch { return `${amount.toFixed(2)} ${currency.toUpperCase()}` }
}
const numberOrNull = (v: unknown) => typeof v === "number" && Number.isFinite(v) ? v : null
const arr = <T>(value: T[] | null | undefined): T[] => Array.isArray(value) ? value : []
export type RawProduct = {
  id: string; handle: string; title: string; description?: string | null; thumbnail?: string | null; created_at?: string | null;
  images?: { url?: string | null }[] | null;
  categories?: { id: string; name?: string | null }[] | null;
  collection?: { id: string; title?: string | null } | null;
  options?: { id: string; title?: string | null; values?: { id: string; value?: string | null }[] | null }[] | null;
  variants?: { id: string; title?: string | null; manage_inventory?: boolean; allow_backorder?: boolean; inventory_quantity?: number | null;
    images?: { url?: string | null }[] | null;
    options?: { id?: string; option_id?: string; value?: string | null; option?: { id?: string; title?: string | null } | null }[] | null;
    calculated_price?: { calculated_amount?: number | null; original_amount?: number | null; currency_code?: string | null } | null;
  }[] | null;
}
export function normalize(raw: RawProduct, currency: string): Product {
  const options = arr(raw.options)
  const images = arr(raw.images).map(i => safeImage(i.url)).filter((x): x is string => !!x)
  const thumbnail = safeImage(raw.thumbnail)
  return { id: raw.id, title: raw.title, handle: raw.handle, description: raw.description || "", image: thumbnail || images[0] || null, images: Array.from(new Set([...(thumbnail ? [thumbnail] : []), ...images])), createdAt: raw.created_at || "", categories: arr(raw.categories).map(c => ({ id: c.id, name: c.name || "Category" })), collection: raw.collection ? { id: raw.collection.id, name: raw.collection.title || "Collection" } : null,
    variants: arr(raw.variants).map(v => {
      const price = numberOrNull(v.calculated_price?.calculated_amount)
      return { id: v.id, title: v.title || "Default", price, originalPrice: numberOrNull(v.calculated_price?.original_amount), currency: v.calculated_price?.currency_code || currency,
        available: v.manage_inventory === false || v.allow_backorder === true || typeof v.inventory_quantity !== "number" || v.inventory_quantity > 0,
        image: arr(v.images).map(i => safeImage(i.url)).find(Boolean) || null,
        options: arr(v.options).flatMap(o => {
          const group = options.find(g => g.id === o.option_id || g.id === o.option?.id || arr(g.values).some(x => x.id === o.id))
          const title = o.option?.title || group?.title || "Option"
          return typeof o.value === "string" ? [{ id: o.option_id || group?.id || title, title, value: o.value }] : []
        }) }
    }) }
}
const key = (s: string) => s.trim().toLowerCase()
const SIZE = /^(size|sizes|size\s*\(.*\)|kích cỡ|kích thước|cỡ)$/i
const COLOR = /^(color|colour|colors|colours|màu|màu sắc)$/i
export function optionValues(variant: Variant, kind: "size" | "color") {
  return variant.options.filter(o => (kind === "size" ? SIZE : COLOR).test(o.title.trim())).map(o => o.value)
}
export function isSale(v: Variant) { return v.price !== null && v.originalPrice !== null && v.originalPrice > v.price }
export function lowest(product: Product): Variant | null {
  return product.variants.filter(v => v.price !== null).reduce<Variant | null>((best, v) => !best || v.price! < best.price! ? v : best, null)
}
export function isNew(product: Product, now: number) {
  const age = now - Date.parse(product.createdAt)
  return Number.isFinite(age) && age >= 0 && age < 30 * 24 * 60 * 60 * 1000
}
export function facets(products: Product[]) {
  const categories = new Map<string, Choice>(), collections = new Map<string, Choice>(), sizes = new Set<string>(), colors = new Set<string>()
  for (const p of products) {
    p.categories.forEach(c => categories.set(c.id, c))
    if (p.collection) collections.set(p.collection.id, p.collection)
    for (const v of p.variants) { optionValues(v, "size").forEach(x => sizes.add(x)); optionValues(v, "color").forEach(x => colors.add(x)) }
  }
  const choices = (m: Map<string, Choice>) => Array.from(m.values()).sort((a,b) => a.name.localeCompare(b.name))
  const sizeRank = (s: string) => ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"].indexOf(s.toUpperCase())
  return { categories: choices(categories), collections: choices(collections), sizes: Array.from(sizes).sort((a,b) => { const x = sizeRank(a), y = sizeRank(b); return x >= 0 && y >= 0 ? x-y : x >= 0 ? -1 : y >= 0 ? 1 : a.localeCompare(b, undefined, { numeric: true }) }), colors: Array.from(colors).sort((a,b) => a.localeCompare(b)) }
}
const amount = (s: string) => s.trim() !== "" && Number.isFinite(Number(s)) && Number(s) >= 0 ? Number(s) : null
export function filterProducts(products: Product[], f: Filters, savedIds: string[]) {
  const words = key(f.q).split(/\s+/).filter(Boolean), min = amount(f.min), max = amount(f.max)
  const saved = new Set(savedIds)
  const matchingVariant = (v: Variant) =>
    (!f.sizes.length || optionValues(v,"size").some(x => f.sizes.some(y => key(x) === key(y)))) &&
    (!f.colors.length || optionValues(v,"color").some(x => f.colors.some(y => key(x) === key(y)))) &&
    (!f.sale || isSale(v)) && (!f.available || (v.available && v.price !== null)) &&
    (min === null || (v.price !== null && v.price >= min)) && (max === null || (v.price !== null && v.price <= max))
  const needVariant = !!(f.sizes.length || f.colors.length || f.sale || f.available || min !== null || max !== null)
  const result = products.filter(p => {
    const searchText = key([p.title,p.description,p.handle,p.collection?.name,...p.categories.map(c=>c.name),...p.variants.flatMap(v=>v.options.map(o=>o.value))].filter(Boolean).join(" "))
    return (!f.saved || saved.has(p.id)) && (!f.categories.length || p.categories.some(c=>f.categories.includes(c.id))) && (!f.collections.length || !!p.collection && f.collections.includes(p.collection.id)) && words.every(w=>searchText.includes(w)) && (!needVariant || p.variants.some(matchingVariant))
  })
  const priceFor = (p: Product) => lowest({ ...p, variants: needVariant ? p.variants.filter(matchingVariant) : p.variants })?.price ?? null
  if (f.sort === "price-asc" || f.sort === "price-desc") result.sort((a,b) => { const x = priceFor(a), y = priceFor(b); return x === null ? (y === null ? 0 : 1) : y === null ? -1 : f.sort === "price-asc" ? x-y : y-x })
  else if (f.sort === "newest") result.sort((a,b) => (Date.parse(b.createdAt)||0)-(Date.parse(a.createdAt)||0))
  else if (f.sort === "title") result.sort((a,b) => a.title.localeCompare(b.title))
  return result
}
export function activeCount(f: Filters) { return f.categories.length + f.collections.length + f.sizes.length + f.colors.length + Number(!!f.q.trim()) + Number(!!f.min) + Number(!!f.max) + Number(f.sale) + Number(f.available) + Number(f.saved) }
