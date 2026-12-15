"use client"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import { useWishlist } from "./wishlist"
import { Icon } from "./icons"
import styles from "./fashion.module.css"
export default function WishlistLink() { const ids=useWishlist(); return <LocalizedClientLink href="/store?saved=1" className={styles.headerAction} aria-label={`Saved items (${ids.length})`}><Icon name="heart"/><span>Saved{ids.length>0?` (${ids.length})`:""}</span></LocalizedClientLink> }
