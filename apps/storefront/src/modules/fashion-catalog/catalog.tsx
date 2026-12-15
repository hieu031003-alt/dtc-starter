"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { addToCart } from "@lib/data/cart"
import { BRAND, PAGE_SIZE } from "./brand"
import { Icon } from "./icons"
import Media from "./media"
import { activeCount, defaults, facets, filterProducts, isNew, isSale, lowest, money, optionValues, type Choice, type Filters, type Product, type Sort } from "./model"
import { toggleWishlist, useWishlist } from "./wishlist"
import s from "./fashion.module.css"

type Props = { countryCode: string; currency: string; products: Product[]; total: number; truncated: boolean; now: number; initial: Filters; home?: boolean }
const sortLabels: Record<Sort,string> = { featured:"Default order", newest:"Newest first", "price-asc":"Price: low to high", "price-desc":"Price: high to low", title:"Name A–Z" }
const toggle = (items:string[],value:string) => items.includes(value)?items.filter(x=>x!==value):[...items,value]

function Group({title,children}:{title:string;children:ReactNode}) { return <details open className={s.filterGroup}><summary>{title}</summary><div className={s.filterItems}>{children}</div></details> }
function Checkbox({checked,onChange,children}:{checked:boolean;onChange:()=>void;children:ReactNode}) { return <label className={s.check}><input type="checkbox" checked={checked} onChange={onChange}/><span>{children}</span></label> }
function ChoiceList({choices,selected,onChange}:{choices:Choice[];selected:string[];onChange:(id:string)=>void}) { return <>{choices.map(c=><Checkbox key={c.id} checked={selected.includes(c.id)} onChange={()=>onChange(c.id)}>{c.name}</Checkbox>)}</> }
function Chips({choices,selected,onChange}:{choices:string[];selected:string[];onChange:(id:string)=>void}) { return <div className={s.chips}>{choices.map(c=><button key={c} type="button" aria-pressed={selected.includes(c)} className={selected.includes(c)?s.chipActive:s.chip} onClick={()=>onChange(c)}>{c}</button>)}</div> }

function Hero({products,countryCode}:{products:Product[];countryCode:string}) {
  const featured = products.find(p=>!!p.image) || products[0]
  const images = products.filter(p=>!!p.image).slice(0,3)
  return <section className={s.hero} aria-label="Discover the catalog">
    <div className={s.heroCopy}><div className={s.eyebrow}><span/> THE EDIT / 01</div><h1>Style made<br/>for <em>every day.</em></h1><p>{BRAND.description}</p><div className={s.heroActions}><Link className={s.primary} href={`/${countryCode}/store`}>Explore all clothing <Icon name="arrow"/></Link><Link className={s.outline} href={`/${countryCode}/store?sort=newest`}>New arrivals</Link></div><div className={s.heroMeta}><Icon name="grid" width={16} height={16}/> Discover the latest collections</div></div>
    <div className={s.heroVisual}><div className={s.heroOrbit}/><span className={s.heroLabel}>THE COLLECTION</span>{featured ? <Link href={`/${countryCode}/products/${encodeURIComponent(featured.handle)}`} className={s.heroImage}><Media src={featured.image} alt={featured.title} eager/><div className={s.heroCaption}><span>{featured.title}</span><Icon name="arrow"/></div></Link>:<div className={s.heroImage}><Media src={null} alt=""/></div>}
      <div className={s.heroMini}>{images.slice(1).map(p=><Link key={p.id} href={`/${countryCode}/products/${encodeURIComponent(p.handle)}`} aria-label={p.title}><Media src={p.image} alt={p.title}/></Link>)}</div><span className={s.heroIndex}>01 — {String(Math.max(images.length,1)).padStart(2,"0")}</span>
    </div>
  </section>
}

function Card({p,countryCode,currency,saved,onQuick,now}:{p:Product;countryCode:string;currency:string;saved:boolean;onQuick:()=>void;now:number}) {
  const v=lowest(p), onSale=!!v&&isSale(v), colors=Array.from(new Set(p.variants.flatMap(x=>optionValues(x,"color")))), sizes=Array.from(new Set(p.variants.flatMap(x=>optionValues(x,"size"))))
  const purchasable=p.variants.some(x=>x.available&&x.price!==null)
  const href=`/${countryCode}/products/${encodeURIComponent(p.handle)}`
  const differentPrices = new Set(p.variants.map(x=>x.price).filter(x=>x!==null)).size>1
  return <article className={s.product}>
    <div className={s.productImage}><Link href={href} aria-label={`View ${p.title}`}><Media src={p.image} alt={p.title}/></Link><div className={s.badges}>{onSale&&<span className={s.saleBadge}>Sale</span>}{!onSale&&isNew(p,now)&&<span className={s.newBadge}>New</span>}{!purchasable&&<span className={s.soldBadge}>{p.variants.some(x=>x.price!==null)?"Sold out":"Unavailable"}</span>}</div><button className={`${s.heart} ${saved?s.heartOn:""}`} type="button" aria-pressed={saved} aria-label={`${saved?"Remove from":"Add to"} saved items: ${p.title}`} onClick={()=>toggleWishlist(p.id)}><Icon name="heart"/></button></div>
    <div className={s.productInfo}><p className={s.productKicker}>{p.categories[0]?.name||p.collection?.name||"Clothing"}</p><Link className={s.productTitle} href={href}>{p.title}</Link><div className={s.prices}><span className={onSale?s.salePrice:""}>{differentPrices&&v?"From ":""}{money(v?.price??null,v?.currency||currency)}</span>{onSale&&<del>{money(v?.originalPrice??null,v?.currency||currency)}</del>}</div><div className={s.variantSummary}>{colors.length>0?`${colors.length} color${colors.length>1?"s":""}`:""}{colors.length>0&&sizes.length>0?" · ":""}{sizes.length>0?`${sizes.length} size${sizes.length>1?"s":""}`:""}</div><button className={s.quick} type="button" onClick={onQuick}>{purchasable?"Quick shop":"View options"}<Icon name="arrow" width={16} height={16}/></button></div>
  </article>
}

function QuickShop({product,countryCode,currency,onClose}:{product:Product;countryCode:string;currency:string;onClose:()=>void}) {
  const dialog=useRef<HTMLDialogElement>(null), router=useRouter()
  const purchasable=product.variants.filter(v=>v.available&&v.price!==null)
  const [variant,setVariant]=useState(purchasable.length===1?purchasable[0].id:"")
  const [quantity,setQuantity]=useState(1), [busy,setBusy]=useState(false), [error,setError]=useState(""), [added,setAdded]=useState(false)
  const selected=product.variants.find(v=>v.id===variant), shown=selected||lowest(product)
  useEffect(()=>{const el=dialog.current;if(el&&!el.open)el.showModal();return()=>{if(el?.open)el.close()}},[])
  async function add() { if(!selected||!selected.available||selected.price===null||busy)return;setBusy(true);setError("");try { await addToCart({variantId:selected.id,quantity,countryCode});setAdded(true);router.refresh() } catch(e) { setError(e instanceof Error?e.message:"Unable to add this item. Please try again.") } finally {setBusy(false)} }
  return <dialog ref={dialog} className={s.dialog} aria-labelledby="fashion-quick-title" onCancel={e=>{e.preventDefault();if(!busy)onClose()}} onClick={e=>{if(e.target===e.currentTarget&&!busy)onClose()}}>
    <div className={s.dialogBody}><button className={s.dialogClose} type="button" onClick={onClose} disabled={busy} aria-label="Close quick shop"><Icon name="close"/></button><div className={s.dialogImage}><Media src={selected?.image||product.image} alt={product.title}/></div><div className={s.dialogContent}><div className={s.eyebrow}>QUICK SHOP</div><h2 id="fashion-quick-title">{product.title}</h2><p className={s.dialogPrice}>{money(shown?.price??null,shown?.currency||currency)} {shown&&isSale(shown)&&<del>{money(shown.originalPrice,shown.currency)}</del>}</p><p className={s.dialogDesc}>{product.description||"Choose your preferred option to add this item to your bag."}</p>
      <label className={s.field}>Size / color / variant<select value={variant} onChange={e=>{setVariant(e.target.value);setAdded(false);setError("")}} disabled={busy}><option value="">Choose an option</option>{product.variants.map(v=><option key={v.id} value={v.id} disabled={!v.available||v.price===null}>{v.options.length?v.options.map(o=>`${o.title}: ${o.value}`).join(" / "):v.title} — {money(v.price,v.currency)}{!v.available?" (sold out)":""}</option>)}</select></label>
      <label className={s.field}>Quantity<select value={quantity} onChange={e=>{setQuantity(Number(e.target.value));setAdded(false)}} disabled={busy}>{Array.from({length:10},(_,i)=>i+1).map(n=><option key={n}>{n}</option>)}</select></label>
      {error&&<p className={s.error} role="alert">{error}</p>}{added&&<p className={s.success} role="status"><Icon name="check"/> Added to your bag.</p>}
      <button className={s.primary} type="button" disabled={!selected||!selected.available||selected.price===null||busy||added} onClick={add}><Icon name="bag"/>{busy?"Adding…":added?"Added to bag":"Add to bag"}</button>{added&&<Link className={s.outline} href={`/${countryCode}/cart`}>View bag <Icon name="arrow"/></Link>}
      <Link className={s.textLink} href={`/${countryCode}/products/${encodeURIComponent(product.handle)}`}>See full product details <Icon name="arrow" width={16} height={16}/></Link></div></div>
  </dialog>
}

export default function Catalog({countryCode,currency,products,total,truncated,now,initial,home=false}:Props) {
  const [f,setF]=useState<Filters>(initial), [page,setPage]=useState(1), [mobileFilters,setMobileFilters]=useState(false), [quick,setQuick]=useState<Product|null>(null)
  const wishlist=useWishlist(), available=useMemo(()=>facets(products),[products])
  const filtered=useMemo(()=>filterProducts(products,f,wishlist),[products,f,wishlist])
  const pages=Math.max(1,Math.ceil(filtered.length/PAGE_SIZE)), current=Math.min(page,pages), shown=filtered.slice((current-1)*PAGE_SIZE,current*PAGE_SIZE)
  const count=activeCount(f)
  const patch=(next:Partial<Filters>)=>{setF(old=>({...old,...next}));setPage(1)}
  const reset=()=>{setF({...defaults});setPage(1)}
  const heading=f.saved?"Your saved items":f.q?`Search results for “${f.q}”`:"Shop all clothing"
  const groups=available.categories.slice(0,7)
  return <div className={s.shell}>
    <div className={s.wrap}>
      {home?<Hero products={products} countryCode={countryCode}/>:<div className={s.crumb}><Link href={`/${countryCode}`}>Home</Link><Icon name="chevron" width={14} height={14}/><span>{f.saved?"Saved items":"Shop"}</span></div>}
      {home&&<section className={s.categorySection} aria-label="Shop categories"><div className={s.sectionTitle}><div><span className={s.eyebrow}>FIND YOUR STYLE</span><h2>Shop by category</h2></div><Link href={`/${countryCode}/store`} className={s.textLink}>View all <Icon name="arrow" width={16} height={16}/></Link></div><div className={s.categoryTiles}>{groups.length?groups.map(c=>{const p=products.find(p=>p.categories.some(x=>x.id===c.id)&&p.image);return <Link className={s.categoryTile} key={c.id} href={`/${countryCode}/store?category=${encodeURIComponent(c.id)}`}><Media src={p?.image||null} alt=""/><span>{c.name}<Icon name="arrow" width={16} height={16}/></span></Link>}):available.collections.length?available.collections.slice(0,6).map(c=><Link className={s.categoryTile} key={c.id} href={`/${countryCode}/store?collection=${encodeURIComponent(c.id)}`}><Media src={products.find(p=>p.collection?.id===c.id)?.image||null} alt=""/><span>{c.name}<Icon name="arrow" width={16} height={16}/></span></Link>):<Link className={s.categoryTile} href={`/${countryCode}/store`}><Media src={null} alt=""/><span>All clothing<Icon name="arrow"/></span></Link>}</div></section>}
      <div className={s.sectionTitle} id="catalog"><div><div className={s.eyebrow}>{f.saved?"YOUR EDIT":"THE CATALOG"}</div>{home?<h2>{heading}</h2>:<h1>{heading}</h1>}<p>{filtered.length} {filtered.length===1?"item":"items"}{!truncated&&count===0?" to explore":""} · {currency.toUpperCase()}</p></div></div>
      {truncated&&<div className={s.notice}>Showing up to {products.length} of {total} products in this catalog. Filters apply to these loaded products.</div>}
      <div className={s.toolbar}><button className={s.mobileFilter} onClick={()=>setMobileFilters(v=>!v)} type="button" aria-expanded={mobileFilters}><Icon name="filter"/> Filters{count?` (${count})`:""}</button><div className={s.catalogSearch}><Icon name="search" width={18} height={18}/><input type="search" placeholder="Search this catalog" aria-label="Search this catalog" value={f.q} onChange={e=>patch({q:e.target.value})}/></div><label className={s.sort}><span>Sort by</span><select aria-label="Sort products" value={f.sort} onChange={e=>patch({sort:e.target.value as Sort})}>{Object.entries(sortLabels).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select></label></div>
      <div className={s.catalogGrid}>
        <aside className={`${s.filters} ${mobileFilters?s.filtersOpen:""}`} aria-label="Product filters"><div className={s.filterHead}><span><Icon name="filter"/> Filters{count?` (${count})`:""}</span><button className={s.reset} type="button" onClick={reset}>Clear all</button></div>
          {available.categories.length>0&&<Group title="Category"><ChoiceList choices={available.categories} selected={f.categories} onChange={id=>patch({categories:toggle(f.categories,id)})}/></Group>}
          {available.collections.length>0&&<Group title="Collection"><ChoiceList choices={available.collections} selected={f.collections} onChange={id=>patch({collections:toggle(f.collections,id)})}/></Group>}
          {available.sizes.length>0&&<Group title="Size"><Chips choices={available.sizes} selected={f.sizes} onChange={v=>patch({sizes:toggle(f.sizes,v)})}/></Group>}
          {available.colors.length>0&&<Group title="Color"><Chips choices={available.colors} selected={f.colors} onChange={v=>patch({colors:toggle(f.colors,v)})}/></Group>}
          <Group title={`Price (${currency.toUpperCase()})`}><div className={s.priceInputs}><label>Min<input aria-label="Minimum price" type="number" min="0" step="any" placeholder="0" value={f.min} onChange={e=>patch({min:e.target.value})}/></label><span>–</span><label>Max<input aria-label="Maximum price" type="number" min="0" step="any" placeholder="Any" value={f.max} onChange={e=>patch({max:e.target.value})}/></label></div>{f.min&&f.max&&Number(f.min)>Number(f.max)&&<p className={s.error}>Minimum exceeds maximum.</p>}</Group>
          <Group title="More"><Checkbox checked={f.sale} onChange={()=>patch({sale:!f.sale})}>On sale</Checkbox><Checkbox checked={f.available} onChange={()=>patch({available:!f.available})}>In stock</Checkbox><Checkbox checked={f.saved} onChange={()=>patch({saved:!f.saved})}>Saved items only</Checkbox></Group>
          <button type="button" className={`${s.primary} ${s.mobileApply}`} onClick={()=>setMobileFilters(false)}>Show {filtered.length} items</button>
        </aside>
        <section className={s.results} aria-label="Products"><div className={s.resultMeta}><span aria-live="polite">{filtered.length?`Showing ${(current-1)*PAGE_SIZE+1}–${Math.min(current*PAGE_SIZE,filtered.length)} of ${filtered.length}`:"No matching items"}</span>{count>0&&<button type="button" className={s.reset} onClick={reset}>Reset filters</button>}</div>
          {shown.length?<div className={s.productGrid}>{shown.map(p=><Card key={p.id} p={p} countryCode={countryCode} currency={currency} saved={wishlist.includes(p.id)} now={now} onQuick={()=>setQuick(p)}/>)}</div>:<div className={s.empty}><Icon name={f.saved?"heart":"search"} width={38} height={38}/><h2>{f.saved?"No saved items in this view":products.length?"No matching products":"Your catalog is empty"}</h2><p>{products.length?"Try another search or clear the filters.":"Publish products and assign them to your store’s sales channel in Medusa Admin."}</p><button type="button" className={s.primary} onClick={reset}>Browse all products</button></div>}
          {pages>1&&<nav className={s.pagination} aria-label="Catalog pagination"><button type="button" disabled={current===1} onClick={()=>{setPage(current-1);document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"})}}>Previous</button><span>Page {current} of {pages}</span><button type="button" disabled={current===pages} onClick={()=>{setPage(current+1);document.getElementById("catalog")?.scrollIntoView({behavior:"smooth"})}}>Next <Icon name="chevron" width={16} height={16}/></button></nav>}
        </section>
      </div>
      <section className={s.serviceStrip}><div><Icon name="globe"/><div><strong>Shop your region</strong><span>See prices in your selected currency.</span></div></div><div><Icon name="box"/><div><strong>Delivery information</strong><Link href={`/${countryCode}/shipping`}>Explore shipping options</Link></div></div><div><Icon name="bag"/><div><strong>Manage your orders</strong><Link href={`/${countryCode}/account`}>Visit your account</Link></div></div></section>
    </div>
    {quick&&<QuickShop key={quick.id} product={quick} countryCode={countryCode} currency={currency} onClose={()=>setQuick(null)}/>}
  </div>
}
