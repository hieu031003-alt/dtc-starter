"use client"
import { useSyncExternalStore } from "react"
const KEY = "form-field:wishlist:v1", EVENT = "form-field:wishlist-changed"
const empty = "[]"
function snapshot() { try { return localStorage.getItem(KEY) || empty } catch { return empty } }
function subscribe(callback:()=>void) {
  window.addEventListener("storage", callback); window.addEventListener(EVENT, callback)
  return () => { window.removeEventListener("storage", callback); window.removeEventListener(EVENT, callback) }
}
export function useWishlist(): string[] {
  const raw=useSyncExternalStore(subscribe,snapshot,()=>empty)
  try { const parsed:unknown=JSON.parse(raw); return Array.isArray(parsed)?parsed.filter((x):x is string=>typeof x==="string"):[] } catch { return [] }
}
export function toggleWishlist(id:string) {
  try {
    const raw:unknown=JSON.parse(snapshot()), ids=Array.isArray(raw)?raw.filter((x):x is string=>typeof x==="string"):[]
    localStorage.setItem(KEY,JSON.stringify(ids.includes(id)?ids.filter(x=>x!==id):[...ids,id])); window.dispatchEvent(new Event(EVENT))
  } catch { /* Browser may disallow localStorage. */ }
}
