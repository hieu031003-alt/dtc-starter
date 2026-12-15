import "server-only"
import { listProducts } from "@lib/data/products"
import { getRegion } from "@lib/data/regions"
import { CATALOG_BATCH, CATALOG_LIMIT } from "./brand"
import { normalize, type Product, type RawProduct } from "./model"

export async function loadCatalog(countryCode: string) {
  const region = await getRegion(countryCode)
  if (!region) return null
  // Uses the DTC Starter's real, authenticated, region-aware Store API helper.
  const fields = "*variants.calculated_price,+variants.inventory_quantity,*variants.images,*variants.options,*options,*options.values,*images,*categories,*collection"
  const getPage = (pageParam: number) => listProducts({ countryCode, pageParam, queryParams: { limit: CATALOG_BATCH, fields } })
  const first = await getPage(1)
  const total = first.response.count
  const pages = Math.min(Math.ceil(total / CATALOG_BATCH), Math.ceil(CATALOG_LIMIT / CATALOG_BATCH))
  const rest = await Promise.all(Array.from({ length: Math.max(0, pages - 1) }, (_,i) => getPage(i+2)))
  const byId = new Map<string, Product>()
  for (const result of [first,...rest]) for (const raw of result.response.products) {
    const p = normalize(raw as unknown as RawProduct, region.currency_code)
    if (p.id && p.handle) byId.set(p.id, p)
  }
  const products = Array.from(byId.values()).slice(0,CATALOG_LIMIT)
  return { products, currency: region.currency_code, total, truncated: products.length < total, now: Date.now() }
}
