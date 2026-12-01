"use client";

import { useEffect, useMemo, useState } from "react";

type Product = {
  id:string; title:string; price_minor?:number; price?:number; currency?:string;
  seller?:string; seller_id?:string; seller_username?:string; rating?:number; reviews?:number;
  category?:string; category_id?:string; image?:string; image_url?:string;
  available_stock?:number; status?:string; description?:string;
  fulfillment_type?:"meeting"|"pickup";
};
type User = { id:string; first_name:string; username?:string; role:string };

declare global {
  interface Window { Telegram?: { WebApp?: {
    ready:()=>void; expand:()=>void; initData?:string;
    openLink?:(url:string)=>void; openTelegramLink?:(url:string)=>void;
  }}}
}

const money=(minor:number,currency="RUB")=>new Intl.NumberFormat("ru-RU",{style:"currency",currency,maximumFractionDigits:0}).format(Number(minor||0)/100);
const api=()=>process.env.NEXT_PUBLIC_API_URL||(process.env.NODE_ENV==="production"?"https://nookly-api.vercel.app":"http://localhost:3001");
const logo=()=>`data:image/svg+xml;charset=utf-8,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256"><rect width="256" height="256" rx="54" fill="#fff"/><path d="M78 192V64h26l48 75V64h26v128h-26l-48-75v75H78z" fill="#1769ff"/></svg>')}`;
function NooklyLogo({className=""}:{className?:string}){return <svg className={className} viewBox="0 0 256 256" aria-label="Nookly" role="img"><rect width="256" height="256" rx="54" fill="#fff"/><path d="M78 192V64h26l48 75V64h26v128h-26l-48-75v75H78z" fill="#1769ff"/></svg>}
function tgInit(){return typeof window!=="undefined"?window.Telegram?.WebApp?.initData||"":"";}
function openTelegram(username:string|undefined,message?:string){
 const clean=String(username||"").replace(/^@/,"").trim(); if(!clean)return false;
 const url="https://t.me/"+clean+(message?"?text="+encodeURIComponent(message):"");
 try{if(window.Telegram?.WebApp?.openTelegramLink)window.Telegram.WebApp.openTelegramLink(url);else if(window.Telegram?.WebApp?.openLink)window.Telegram.WebApp.openLink(url);else window.open(url,"_blank","noopener,noreferrer")}catch{window.open(url,"_blank","noopener,noreferrer")}
 return true;
}

export default function Home(){
 const [tab,setTab]=useState<"home"|"catalog"|"digital"|"profile">("home"),[cat,setCat]=useState("Все"),[q,setQ]=useState(""),[selected,setSelected]=useState<Product|null>(null);
 const [products,setProducts]=useState<Product[]>([]),[categories,setCategories]=useState<any[]>([]),[user,setUser]=useState<User|null>(null);
 const [favoriteIds,setFavoriteIds]=useState<Set<string>>(new Set()),[favorites,setFavorites]=useState<any[]>([]),[message,setMessage]=useState(""),[booted,setBooted]=useState(false);
 const [profileView,setProfileView]=useState<"main"|"seller"|"onboard"|"favorites">("main");
 useEffect(()=>{try{window.Telegram?.WebApp?.ready();window.Telegram?.WebApp?.expand()}catch{} load().finally(()=>setBooted(true))},[]);
 useEffect(()=>{if(!message)return;const t=window.setTimeout(()=>setMessage(""),4000);return()=>window.clearTimeout(t)},[message]);
 async function load(){
  try{const r=await fetch(api()+"/api/catalog?limit=50&_catalog=20261201",{cache:"no-store"});if(r.ok){const d=await r.json();setProducts((d.items||[]).map((p:any)=>({...p,price_minor:Number(p.price_minor),price:Number(p.price_minor)/100,image:p.image_url,seller:p.store_name||p.seller_first_name||"Продавец"})))}}catch{setMessage("Каталог временно недоступен. Обнови Nookly.")}
  try{const r=await fetch(api()+"/api/categories",{cache:"no-store"});if(r.ok)setCategories((await r.json()).items||[])}catch{}
  try{const r=await fetch(api()+"/api/me",{headers:{Authorization:"tma "+tgInit()},cache:"no-store"});if(r.ok)setUser((await r.json()).user)}catch{}
  await loadFavorites();
 }
 async function loadFavorites(){const init=tgInit();if(!init)return;try{const r=await fetch(api()+"/api/favorites",{headers:{Authorization:"tma "+init},cache:"no-store"});if(r.ok){const d=await r.json();const arr=d.items||d||[];setFavorites(arr);setFavoriteIds(new Set(arr.map((x:any)=>x.product_id||x.id)))}}catch{}}
 async function toggleFavorite(p:Product){const init=tgInit();if(!init){setMessage("Открой Nookly внутри Telegram.");return}const isFav=favoriteIds.has(p.id);const r=await fetch(api()+"/api/favorites/"+p.id,{method:isFav?"DELETE":"POST",headers:{Authorization:"tma "+init}});if(!r.ok){setMessage("Не удалось изменить избранное");return}await loadFavorites();setMessage(isFav?"Удалено из избранного":"Добавлено в избранное")}
 const categoryNames=useMemo(()=>["Все",...categories.map((x:any)=>String(x.name)).filter(Boolean)],[categories]);
 const digitalCategories=["Telegram Premium","VPN","Музыка","Игры","Софт","Онлайн-сервисы"];
 const items=useMemo(()=>products.filter(p=>(tab==="digital"?digitalCategories.some(x=>String(p.category||"").toLowerCase().includes(x.toLowerCase())):(cat==="Все"||p.category===cat||p.category_id===categories.find((x:any)=>x.name===cat)?.id))&&(!q||p.title.toLowerCase().includes(q.toLowerCase()))),[products,cat,q,categories,tab]);
 if(!booted)return <div className="app"><main className="shell boot"><div className="boot-logo boot-logo-nookly"><NooklyLogo/></div><div className="boot-brand">Nookly</div><p>Загружаем маркетплейс…</p></main></div>;
 if(selected)return <ProductDetail product={selected} back={()=>setSelected(null)} onFavorite={toggleFavorite} isFavorite={favoriteIds.has(selected.id)}/>;
 if(profileView==="seller" && user?.role==="seller")return <div className="app"><main className="shell"><SellerPanel user={user} back={()=>setProfileView("main")} setMessage={setMessage} categories={categories}/></main></div>;
 if(profileView==="onboard")return <div className="app"><main className="shell"><SellerOnboard back={()=>setProfileView("main")} onDone={async()=>{await load();setProfileView("seller")}} setMessage={setMessage}/></main></div>;
 if(profileView==="favorites")return <div className="app"><main className="shell"><Favorites items={favorites} back={()=>setProfileView("main")} open={async(id)=>{const r=await fetch(api()+"/api/products/"+id,{cache:"no-store"});if(r.ok){const p=(await r.json()).product;setSelected({...p,image:p.images?.[0]?.url||p.image_url||""});setProfileView("main")}}}/></main></div>;
 const page=tab==="profile"?<Profile user={user} favoritesCount={favorites.length} openFavorites={()=>setProfileView("favorites")} openSeller={()=>setProfileView("seller")} openOnboard={()=>setProfileView("onboard")}/>:<>
  {tab==="home"&&<section className="market-hero"><div className="market-hero-glow"/><div className="market-hero-copy"><span className="eyebrow">NOOKLY MARKET</span><h1>Выбери.<br/>Напиши. Забери.</h1><p>Покупай и продавай напрямую. Без подписок, комиссий и встроенных чатов.</p><div className="market-hero-actions"><button className="primary hero-btn" onClick={()=>setTab("catalog")}><span className="btn-icon">⌕</span><span>Открыть маркет</span></button><button className="secondary hero-btn" onClick={()=>setTab("digital")}><span className="btn-icon">✦</span><span>Digital</span></button>{user?.role!=="seller"&&<button className="secondary hero-btn seller-hero-btn" onClick={()=>setProfileView("onboard")}><span className="btn-icon">＋</span><span>Продавать</span></button>}</div></div><div className="market-hero-orb"><NooklyLogo/></div></section>}
  <label className="search market-search">⌕<input value={q} onChange={e=>setQ(e.target.value)} placeholder="Найти товар"/></label>
  <div className="chips">{categoryNames.map(c=><button key={c} className={"chip "+(cat===c?"active":"")} onClick={()=>setCat(c)}>{c}</button>)}</div>
  <div className="section-head"><h2>{tab==="digital"?"Digital":tab==="home"&&!q&&cat==="Все"?"Популярное":cat}</h2><span>{items.length} товаров</span></div>
  {tab==="home"&&!q&&cat==="Все"&&<section className="direction-grid"><button onClick={()=>setTab("catalog")}><span className="direction-icon">🛍️</span><b>Маркет</b><small>Товары и находки</small></button><button onClick={()=>setTab("digital")}><span className="direction-icon digital">✦</span><b>Digital</b><small>Подписки и сервисы</small></button><button onClick={()=>setCat("Выгодное")}><span className="direction-icon deals">%</span><b>Выгодное</b><small>Лучшие цены</small></button></section>}
  {items.length?<div className="grid">{items.map(p=><Card key={p.id} p={p} open={()=>setSelected(p)} onFavorite={toggleFavorite} isFavorite={favoriteIds.has(p.id)}/>)}</div>:<div className="empty-state"><b>{q?"Ничего не нашли":"Пока нет товаров"}</b><span>{q?"Измени запрос или категорию.":"Товары появятся здесь после публикации продавцами."}</span></div>}
 </>;
 return <div className="app"><main className="shell"><header className="top"><div className="brand"><div className="brand-mark brand-mark-nookly"><NooklyLogo/></div><div><div className="brand-name">Nookly</div><div className="tagline">Маркетплейс без лишнего</div></div></div></header>{message&&<div className="notice-banner"><span>{message}</span><button onClick={()=>setMessage("")}>×</button></div>}{page}<nav className="bottom-nav-v6">{[["home","Главная"],["catalog","Маркет"],["digital","Digital"],["profile","Профиль"]].map(([id,label])=><button key={id} className={"nav "+(tab===id?"active":"")} onClick={()=>setTab(id as any)}><span className={"nav-icon-new "+id}>{id==="home"?"⌂":id==="catalog"?"◫":id==="digital"?"✦":"●"}</span><span className="nav-label-new">{label}</span></button>)}</nav></main></div>;
}

function Card({p,open,onFavorite,isFavorite}:{p:Product;open:()=>void;onFavorite:(p:Product)=>Promise<void>;isFavorite:boolean}){
 const stock=Number(p.available_stock??0);
 return <article className="product-card" onClick={open}><div className="product-card-image"><img src={p.image||p.image_url||logo()} alt="" loading="lazy" onError={e=>{e.currentTarget.src=logo()}}/><button className={"favorite-sticker "+(isFavorite?"active":"")} onClick={e=>{e.stopPropagation();void onFavorite(p)}}>{isFavorite?"♥":"♡"}</button>{stock>0&&stock<=3&&<span className="stock-sticker">Осталось {stock}</span>}</div><div className="product-card-body"><span className="product-card-category">{p.category||"Товар"}</span><h3>{p.title}</h3><div className="product-card-seller"><span>●</span>{p.seller||"Продавец"}</div><div className="product-card-footer"><strong>{money(Number(p.price_minor??0),p.currency)}</strong><span className="small">Написать →</span></div></div></article>;
}

function ProductDetail({product:p,back,onFavorite,isFavorite}:{product:Product;back:()=>void;onFavorite:(p:Product)=>Promise<void>;isFavorite:boolean}){
 const message="Здравствуйте! Интересует товар «"+p.title+"» за "+money(Number(p.price_minor??0),p.currency)+".";
 return <div className="app"><main className="shell detail"><button className="icon-btn back" onClick={back}>←</button><div className="detail-image"><img src={p.image||p.image_url||logo()} alt={p.title} onError={e=>{e.currentTarget.src=logo()}}/></div><div className="row" style={{justifyContent:"space-between",alignItems:"center"}}><div><h1>{p.title}</h1><div className="seller">♙ {p.seller||"Продавец"}</div></div><button className={"favorite-sticker "+(isFavorite?"active":"")} onClick={()=>void onFavorite(p)}>{isFavorite?"♥":"♡"}</button></div><div className="price">{money(Number(p.price_minor??0),p.currency)}</div><div className="meta"><div>Наличие<b>{Number(p.available_stock??0)>0?"В наличии":"Нет"}</b></div><div>Получение<b>{p.fulfillment_type==="meeting"?"Встреча":"Самовывоз"}</b></div><div>Связь<b>Telegram</b></div></div><p className="desc">{p.description||"Описание товара уточняйте у продавца."}</p>{p.seller_username?<button className="primary wide sticky-buy" onClick={()=>openTelegram(p.seller_username,message)}>Написать продавцу в Telegram →</button>:<div className="empty-state"><b>Продавец не указал Telegram</b><span>Связаться с ним через Nookly сейчас нельзя.</span></div>}<p className="small" style={{marginTop:14}}>Nookly не участвует в переписке, оплате и передаче товара. Все условия покупатель и продавец согласовывают напрямую.</p></main></div>;
}

function Profile({user,favoritesCount,openFavorites,openSeller,openOnboard}:{user:User|null;favoritesCount:number;openFavorites:()=>void;openSeller:()=>void;openOnboard:()=>void}){
 const seller=user?.role==="seller"||user?.role==="admin";
 return <div className="profile-page"><div className="profile-card"><div className="row"><div className="avatar nookly-avatar"><NooklyLogo/></div><div><b>{user?.first_name||"Покупатель"}</b><div className="small">{seller?"Продавец":"Покупатель"}{user?.username?" · @"+user.username:""}</div></div></div><div className="menu"><button onClick={openFavorites}><span>Избранное</span><span>{favoritesCount} ›</span></button>{seller?<button onClick={openSeller}><span>Мои товары</span><span>›</span></button>:<button onClick={openOnboard}><span>Стать продавцом</span><span>Бесплатно ›</span></button>}<button onClick={()=>alert("Nookly — бесплатная площадка. Общение и сделки проходят напрямую между покупателем и продавцом в Telegram.")}><span>Как работает Nookly</span><span>›</span></button><button onClick={()=>window.open(new URL((process.env.GITHUB_PAGES==="true"?"/Chipok":"")+"/legal/terms.html",window.location.origin).toString(),"_blank")}><span>Пользовательское соглашение</span><span>↗</span></button><button onClick={()=>window.open(new URL((process.env.GITHUB_PAGES==="true"?"/Chipok":"")+"/legal/privacy.html",window.location.origin).toString(),"_blank")}><span>Политика конфиденциальности</span><span>↗</span></button></div></div></div>;
}

function Favorites({items,back,open}:{items:any[];back:()=>void;open:(id:string)=>Promise<void>}){
 return <div className="hero"><button className="icon-btn" onClick={back}>←</button><div className="section-head"><h1>Избранное</h1><span>{items.length}</span></div>{items.length?<div className="menu">{items.map(x=><button key={x.id} onClick={()=>void open(String(x.product_id||x.id))}><span>{x.title}</span><span>{money(Number(x.price_minor||0),x.currency)} ›</span></button>)}</div>:<div className="empty-state"><b>Избранное пусто</b><span>Сохраняй товары, чтобы вернуться к ним позже.</span></div>}</div>;
}

function SellerOnboard({back,onDone,setMessage}:{back:()=>void;onDone:()=>void;setMessage:(s:string)=>void}){
 const [storeName,setStoreName]=useState(""),[description,setDescription]=useState(""),[busy,setBusy]=useState(false);
 async function submit(){
  if(storeName.trim().length<2)return;setBusy(true);
  try{const r=await fetch(api()+"/api/seller/onboard",{method:"POST",headers:{"content-type":"application/json",Authorization:"tma "+tgInit()},body:JSON.stringify({storeName:storeName.trim(),description:description.trim()||undefined})});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Не удалось создать профиль продавца");setMessage("Профиль продавца создан. Теперь можно бесплатно публиковать товары.");onDone()}catch(e){setMessage(e instanceof Error?e.message:"Ошибка")}finally{setBusy(false)}
 }
 return <div className="hero"><button className="icon-btn" onClick={back}>←</button><h1>Стать продавцом</h1><p>Бесплатно. Без подписки и комиссии. Покупатель увидит ваш товар и сможет написать вам напрямую в Telegram.</p><div className="form-card"><input value={storeName} onChange={e=>setStoreName(e.target.value)} placeholder="Название магазина или имя" maxLength={100}/><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Коротко о товарах (необязательно)" rows={4} maxLength={1000}/><button className="primary wide" disabled={busy||storeName.trim().length<2} onClick={submit}>{busy?"Создаём…":"Создать бесплатный профиль"}</button></div></div>;
}

function SellerPanel({user,back,setMessage,categories}:{user:User;back:()=>void;setMessage:(s:string)=>void;categories:any[]}){
 const [products,setProducts]=useState<any[]>([]),[form,setForm]=useState(false),[editing,setEditing]=useState<any|null>(null);
 const [title,setTitle]=useState(""),[price,setPrice]=useState(""),[stock,setStock]=useState("1"),[description,setDescription]=useState(""),[imageUrl,setImageUrl]=useState(""),[categoryId,setCategoryId]=useState(""),[fulfillment,setFulfillment]=useState<"pickup"|"meeting">("pickup"),[busy,setBusy]=useState(false);
 async function load(){const r=await fetch(api()+"/api/seller/products",{headers:{Authorization:"tma "+tgInit()},cache:"no-store"});if(r.ok)setProducts((await r.json()).items||[])}
 useEffect(()=>{load()},[]);
 function reset(){setForm(false);setEditing(null);setTitle("");setPrice("");setStock("1");setDescription("");setImageUrl("");setCategoryId("");setFulfillment("pickup")}
 function edit(p:any){setEditing(p);setTitle(p.title||"");setPrice(String(Number(p.price_minor||0)/100));setStock(String(p.stock??0));setDescription(p.description||"");setImageUrl(p.image_url||"");setCategoryId(p.category_id||"");setFulfillment(p.fulfillment_type==="meeting"?"meeting":"pickup");setForm(true)}
 async function save(){
  const priceValue=Number(price.replace(",",".")),stockValue=Number(stock);if(!title.trim()||!Number.isFinite(priceValue)||priceValue<=0||!Number.isInteger(stockValue)||stockValue<0)return;setBusy(true);
  try{const payload={title:title.trim(),priceMinor:Math.round(priceValue*100),currency:"RUB",stock:stockValue,description:description.trim()||undefined,imageUrl:imageUrl.trim()||undefined,categoryId:categoryId||undefined,fulfillmentType:fulfillment};const url=editing?api()+"/api/seller/products/"+editing.id:api()+"/api/seller/products";const r=await fetch(url,{method:editing?"PATCH":"POST",headers:{"content-type":"application/json",Authorization:"tma "+tgInit()},body:JSON.stringify(payload)});const d=await r.json().catch(()=>({}));if(!r.ok)throw new Error(d.error||"Не удалось сохранить товар");reset();await load();setMessage(editing?"Товар обновлён.":"Товар опубликован в каталоге.")}catch(e){setMessage(e instanceof Error?e.message:"Ошибка")}finally{setBusy(false)}
 }
 async function remove(p:any){if(!confirm("Скрыть товар «"+p.title+"» из каталога?"))return;const r=await fetch(api()+"/api/seller/products/"+p.id,{method:"DELETE",headers:{Authorization:"tma "+tgInit()}});if(!r.ok){setMessage((await r.json().catch(()=>({}))).error||"Не удалось удалить товар");return}await load();setMessage("Товар скрыт из каталога.")}
 return <div className="seller-page"><button className="icon-btn seller-back" onClick={back}>←</button><div className="seller-hero"><div><div className="eyebrow">БЕСПЛАТНЫЙ КАБИНЕТ</div><h1>{user.first_name}</h1><p>0 ₽ · 0% комиссии · прямой Telegram-контакт.</p></div><div className="balance">FREE</div></div><div className="seller-stats"><div><b>{products.length}</b><span>Товаров</span></div><div><b>0%</b><span>Комиссия</span></div><div><b>@{user.username||"не указан"}</b><span>Telegram</span></div></div><div className="seller-quick"><button className="primary dashboard-btn" onClick={()=>{setEditing(null);setForm(true)}}><span className="btn-icon">＋</span><span>Новый товар</span></button><button className="secondary dashboard-btn" onClick={load}><span className="btn-icon">↻</span><span>Обновить</span></button></div>{form&&<div className="form-card"><input value={title} onChange={e=>setTitle(e.target.value)} placeholder="Название товара"/><input value={price} onChange={e=>setPrice(e.target.value)} placeholder="Цена, ₽" inputMode="decimal"/><input value={stock} onChange={e=>setStock(e.target.value.replace(/\D/g,""))} placeholder="Количество" inputMode="numeric"/><textarea value={description} onChange={e=>setDescription(e.target.value)} placeholder="Описание" rows={4}/><input value={imageUrl} onChange={e=>setImageUrl(e.target.value)} placeholder="Ссылка на фото https://… (необязательно)"/><select value={categoryId} onChange={e=>setCategoryId(e.target.value)}><option value="">Категория</option>{categories.map((c:any)=><option key={c.id} value={c.id}>{c.name}</option>)}</select><select value={fulfillment} onChange={e=>setFulfillment(e.target.value as any)}><option value="pickup">Самовывоз</option><option value="meeting">Встреча</option></select><div className="row"><button className="secondary wide" onClick={reset}>Отмена</button><button className="primary wide" disabled={busy} onClick={save}>{busy?"Сохраняем…":editing?"Сохранить":"Опубликовать"}</button></div></div>}<div className="section-head"><h2>Мои товары</h2><span>{products.length}</span></div>{products.length?<div className="menu">{products.map(p=><div className="menu-row" key={p.id}><div style={{minWidth:0}}><b>{p.title}</b><div className="small">{money(Number(p.price_minor||0),p.currency)} · {Number(p.stock||0)} шт.</div></div><div className="row"><button className="secondary mini" onClick={()=>edit(p)}>Изменить</button><button className="secondary mini danger" onClick={()=>void remove(p)}>Скрыть</button></div></div>)}</div>:<div className="empty-state"><b>Товаров пока нет</b><span>Добавь первый товар — он сразу появится в каталоге.</span></div>}</div>;
}
