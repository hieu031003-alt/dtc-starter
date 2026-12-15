"use client"
import { useParams, useRouter } from "next/navigation"
import { useState } from "react"
import { BRAND } from "./brand"
import { Icon } from "./icons"
import styles from "./fashion.module.css"
export default function SearchBox() {
  const router=useRouter(), params=useParams(), [q,setQ]=useState("")
  const country = typeof params.countryCode === "string" ? params.countryCode : "dk"
  return <form className={styles.searchBox} role="search" onSubmit={e=>{ e.preventDefault(); const term=q.trim(); router.push(`/${country}/store${term?`?q=${encodeURIComponent(term)}`:""}`) }}>
    <Icon name="search"/><input type="search" value={q} onChange={e=>setQ(e.target.value)} placeholder="Search clothing, colors, styles…" aria-label={`Search ${BRAND.name}`}/><button type="submit">Search</button>
  </form>
}
