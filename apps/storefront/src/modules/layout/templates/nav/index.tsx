import { Suspense } from "react"
import { listLocales } from "@lib/data/locales"
import { getLocale } from "@lib/data/locale-actions"
import { listRegions } from "@lib/data/regions"
import { listCategories } from "@lib/data/categories"
import LocalizedClientLink from "@modules/common/components/localized-client-link"
import CartButton from "@modules/layout/components/cart-button"
import SideMenu from "@modules/layout/components/side-menu"
import { BRAND } from "@modules/fashion-catalog/brand"
import { Icon } from "@modules/fashion-catalog/icons"
import SearchBox from "@modules/fashion-catalog/search-box"
import WishlistLink from "@modules/fashion-catalog/wishlist-link"
import s from "@modules/fashion-catalog/fashion.module.css"

export default async function Nav() {
  const [regions,locales,currentLocale,categories] = await Promise.all([listRegions(),listLocales(),getLocale(),listCategories({fields:"id,name,handle,parent_category_id"}).catch(()=>[])])
  const top=categories.filter(c=>!c.parent_category_id).slice(0,6)
  return <header className={s.header}>
    <div className={s.utility}><div className={s.headerWrap}><span>{BRAND.tagline}</span><div><LocalizedClientLink href="/shipping">Shipping</LocalizedClientLink><LocalizedClientLink href="/returns">Returns</LocalizedClientLink><LocalizedClientLink href="/contact">Help</LocalizedClientLink></div></div></div>
    <div className={`${s.headerWrap} ${s.headerMain}`}><div className={s.brandBlock}><div className={s.menu}><SideMenu regions={regions} locales={locales} currentLocale={currentLocale}/></div><LocalizedClientLink href="/" className={s.brand} data-testid="nav-store-link">{BRAND.name}</LocalizedClientLink></div><SearchBox/><div className={s.headerActions}><WishlistLink/><LocalizedClientLink className={s.headerAction} href="/account" data-testid="nav-account-link"><Icon name="user"/><span>Account</span></LocalizedClientLink><div className={s.cartAction}><Icon name="bag"/><Suspense fallback={<LocalizedClientLink href="/cart">Bag</LocalizedClientLink>}><CartButton/></Suspense></div></div></div>
    <nav className={`${s.headerWrap} ${s.categoryNav}`} aria-label="Main navigation"><LocalizedClientLink href="/store" className={s.navAll}><Icon name="grid" width={16} height={16}/> All clothing</LocalizedClientLink><LocalizedClientLink href="/store?sort=newest">New arrivals</LocalizedClientLink>{top.map(c=><LocalizedClientLink key={c.id} href={`/store?category=${encodeURIComponent(c.id)}`}>{c.name}</LocalizedClientLink>)}<LocalizedClientLink href="/store?sale=1" className={s.navSale}>Sale</LocalizedClientLink></nav>
  </header>
}
