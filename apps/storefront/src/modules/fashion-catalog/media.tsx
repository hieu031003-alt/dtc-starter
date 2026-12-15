"use client"
import { useState } from "react"
import { Icon } from "./icons"
import styles from "./fashion.module.css"
export default function Media({src,alt,eager=false}: {src:string|null;alt:string;eager?:boolean}) {
  const [failed,setFailed] = useState<string|null>(null)
  return <span className={styles.media}><span className={styles.placeholder} aria-hidden="true"><Icon name="shirt" width={44} height={44}/></span>{src && src !== failed && <img src={src} alt={alt} loading={eager?"eager":"lazy"} decoding="async" onError={()=>setFailed(src)} />}</span>
}
