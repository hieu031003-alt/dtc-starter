import type { Metadata } from "next"
import { BRAND } from "@modules/fashion-catalog/brand"
import { FashionCatalogPage, type CatalogPageProps } from "@modules/fashion-catalog/catalog-page"
export const dynamic = "force-dynamic"
export const metadata: Metadata = { title: `${BRAND.name} | Clothing & everyday style`, description: BRAND.description }
export default function Home(props:CatalogPageProps) { return <FashionCatalogPage {...props} home/> }
