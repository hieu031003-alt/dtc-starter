import { notFound } from "next/navigation"
import Link from "next/link"
import Catalog from "./catalog"
import { loadCatalog } from "./data"
import { initialFilters } from "./model"
import s from "./fashion.module.css"
export type CatalogPageProps = { params: Promise<{ countryCode: string }>; searchParams?: Promise<Record<string,string|string[]|undefined>> }
export async function FashionCatalogPage({params,searchParams,home=false}:CatalogPageProps & {home?:boolean}) {
  const {countryCode}=await params
  const query=searchParams?await searchParams:{}
  const filters=initialFilters(query)
  // Handle a backend failure separately from an empty catalog.
  const data=await loadCatalog(countryCode).catch(error=>{console.error("Fashion catalog load failed",error);return undefined})
  if(data===null)notFound()
  if(!data)return <div className={s.wrap}><div className={s.empty}><h1>Catalog temporarily unavailable</h1><p>Check the Medusa connection and region configuration, then try again.</p><Link href={`/${countryCode}/store`} className={s.primary}>Try again</Link></div></div>
  return <Catalog key={`${countryCode}:${JSON.stringify(filters)}`} countryCode={countryCode} initial={filters} home={home} {...data}/>
}
