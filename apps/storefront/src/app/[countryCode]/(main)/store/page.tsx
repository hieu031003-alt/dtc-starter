import type { Metadata } from "next"
import { BRAND } from "@modules/fashion-catalog/brand"
import { FashionCatalogPage, type CatalogPageProps } from "@modules/fashion-catalog/catalog-page"
export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: `Shop clothing | ${BRAND.name}`, description: `Browse the ${BRAND.name} catalog by category, size, color and price.` }
export default function StorePage(props:CatalogPageProps) { return <FashionCatalogPage {...props}/> }
