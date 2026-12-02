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
function NooklyLogo({className=""}:{className?:string}){return <svg className={className} viewBox="0 0 256 256" aria-label="Nookly" role="img"><defs><linearGradient id="nooklyGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#9b5cff"/><stop offset="1" stopColor="#651cff"/></linearGradient></defs><rect width="256" height="256" rx="64" fill="url(#nooklyGrad)"/><path d="M70 190V66h30l56 72V66h30v124h-30l-56-72v72H70z" fill="#fff"/></svg>}
function NooklyAvatar(){return <div className="nookly-avatar-fresh" aria-label="Nookly"><span>N</span></div>}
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
 useEffect(()=>{const onKey=(e:KeyboardEvent)=>{if((e.metaKey||e.ctrlKey)&&e.key.toLowerCase()==="k"){e.preventDefault();document.querySelector<HTMLInputElement>(".market-search input")?.focus()}};window.addEventListener("keydown",onKey);return()=>window.removeEventListener("keydown",onKey)},[]);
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
 const items=useMemo(()=>products.filter(p=>{const title=String(p.title||"").toLowerCase();const category=String(p.category||"").toLowerCase();const isDigital=digitalCategories.some(x=>category.includes(x.toLowerCase())||title.includes(x.toLowerCase().replace("telegram premium","premium")));const digitalMatch=cat==="Все"||category.includes(String(cat).toLowerCase());const normalMatch=cat==="Все"||p.category===cat||p.category_id===categories.find((x:any)=>x.name===cat)?.id;return (tab==="digital"?isDigital&&digitalMatch:normalMatch)&&(!q||title.includes(q.toLowerCase()))}),[products,cat,q,categories,tab]);
 if(!booted)return <div className="app"><main className="shell boot"><div className="boot-logo boot-logo-nookly"><NooklyLogo/></div><div className="boot-brand">Nookly</div><p>Загружаем маркетплейс…</p></main></div>;
 if(selected)return <ProductDetail product={selected} back={()=>setSelected(null)} onFavorite={toggleFavorite} isFavorite={favoriteIds.has(selected.id)}/>;
 if(profileView==="seller" && user?.role==="seller")return <div className="app"><main className="shell"><SellerPanel user={user} back={()=>setProfileView("main")} setMessage={setMessage} categories={categories}/></main></div>;
 if(profileView==="onboard")return <div className="app"><main className="shell"><SellerOnboard back={()=>setProfileView("main")} onDone={async()=>{await load();setProfileView("seller")}} setMessage={setMessage}/></main></div>;
 if(profileView==="favorites")return <div className="app"><main className="shell"><Favorites items={favorites} back={()=>setProfileView("main")} open={async(id)=>{const r=await fetch(api()+"/api/products/"+id,{cache:"no-store"});if(r.ok){const p=(await r.json()).product;setSelected({...p,image:p.images?.[0]?.url||p.image_url||""});setProfileView("main")}}}/></main></div>;
 const page=tab==="profile"?<Profile user={user} favoritesCount={favorites.length} openFavorites={()=>setProfileView("favorites")} openSeller={()=>setProfileView("seller")} openOnboard={()=>setProfileView("onboard")}/>:<>
  {tab==="home"&&<section className="home-v4">
    <div className="home-v4-top"><div><span className="home-v4-kicker">NOOKLY</span><h1>Найди своё.</h1><p>Товары, находки и Digital — в одном месте.</p></div><button className="home-v4-digital" onClick={()=>setTab("digital")}><span>✦</span> Digital</button></div>
  </section>}
  <label className="search market-search search-v2"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.8"/><path d="m16.2 16.2 4.2 4.2"/></svg><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Что ищем сегодня?"/><span className="search-kbd">⌘ K</span></label>
  <div className={"chips "+(tab==="home"?"chips-home":"")}>{(tab==="digital"?["Все Digital",...digitalCategories]:tab==="home"?["Все","Дом","Еда","Одежда","Электроника"]:categoryNames).map(c=><button key={c} className={"chip "+((tab==="digital"?(c==="Все Digital"?(cat==="Все"):cat===c):cat===c)?"active":"")} onClick={()=>{if(tab==="digital"){setCat(c==="Все Digital"?"Все":c)}else {setCat(c);if(tab==="home"&&c!=="Все")setTab("catalog")}}}>{c}</button>)}</div>
  {tab==="home"&&items[0]&&<button className="featured-v4" onClick={()=>setSelected(items[0])}>
    <img src={items[0].image||items[0].image_url||logo()} alt="" onError={e=>{e.currentTarget.src=logo()}}/>
    <span className="featured-v4-overlay"/>
    <span className="featured-v4-content"><small>ВЫБОР NOOKLY</small><strong>{items[0].title}</strong><b>{money(Number(items[0].price_minor??0),items[0].currency)}</b><i>Смотреть <em>↗</em></i></span>
  </button>}

  {tab==="digital"&&<section className="digital-showcase"><div className="digital-glow"/><div className="digital-showcase-top"><span>NOOKLY / DIGITAL</span><b>✦</b></div><h2>Сервисы,<br/><em>которые нужны.</em></h2><p>Подписки, VPN, музыка, игры и софт — в формате обычных товаров.</p><div className="digital-pills"><span>Premium</span><span>VPN</span><span>Music</span><span>Games</span></div></section>}<div className="section-head section-head-v2"><div><span className="section-kicker">{tab==="digital"?"NOOKLY / DIGITAL":tab==="home"?"POPULAR NOW":"MARKET"}</span><h2>{tab==="digital"?"Выбирай":tab==="home"&&!q&&cat==="Все"?"Популярное сейчас":cat}</h2></div><button className="section-all" onClick={()=>setTab(tab==="digital"?"digital":"catalog")}>Все <span>↗</span></button></div>
}
}
  {items.length?<div className="grid">{items.map(p=><Card key={p.id} p={p} open={()=>setSelected(p)} onFavorite={toggleFavorite} isFavorite={favoriteIds.has(p.id)}/>)}</div>:<div className="empty-state"><b>{q?"Ничего не нашли":"Пока нет товаров"}</b><span>{q?"Измени запрос или категорию.":"Товары появятся здесь после публикации продавцами."}</span></div>}
 </>;
 return <div className="app"><main className="shell"><header className="top top-v2"><div className="brand"><div className="brand-mark brand-mark-nookly"><NooklyLogo/></div><div><div className="brand-name">Nookly</div><div className="tagline">marketplace for your finds</div></div></div><button className="header-profile profile-v2" onClick={()=>setTab("profile")} aria-label="Профиль"><NooklyAvatar/></button></header>{message&&<div className="notice-banner"><span>{message}</span><button onClick={()=>setMessage("")}>×</button></div>}{page}<nav className="bottom-nav-v6 bottom-nav-v7">{[["home","Главная"],["catalog","Маркет"],["digital","Digital"],["profile","Профиль"]].map(([id,label])=><button key={id} className={"nav "+(tab===id?"active":"")} onClick={()=>setTab(id as any)}><span className={"nav-icon-new "+id}>{id==="home"?<svg viewBox="0 0 24 24"><path d="M4 10.8 12 4l8 6.8v7.4a1.5 1.5 0 0 1-1.5 1.5h-3.7v-5.2H9.2v5.2H5.5A1.5 1.5 0 0 1 4 18.2z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round"/></svg>:id==="catalog"?<svg viewBox="0 0 24 24"><path d="M4 8.5h16l-1.5-4H5.5zM4 8.5v9.8A1.7 1.7 0 0 0 5.7 20h12.6a1.7 1.7 0 0 0 1.7-1.7V8.5M9 12.5h6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"/></svg>:id==="digital"?<svg viewBox="0 0 24 24"><path d="m12 3 1.9 6.1L20 11l-6.1 1.9L12 19l-1.9-6.1L4 11l6.1-1.9z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round"/></svg>:<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3.2" fill="none" stroke="currentColor" strokeWidth="1.8"/><path d="M5 20c.7-3.4 3.1-5.2 7-5.2s6.3 1.8 7 5.2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>}</span><span className="nav-label-new">{label}</span></button>)}</nav></main></div>;
}

function Card({p,open,onFavorite,isFavorite}:{p:Product;open:()=>void;onFavorite:(p:Product)=>Promise<void>;isFavorite:boolean}){
 const stock=Number(p.available_stock??0);
 return <article className="product-card product-card-v2" onClick={open}><div className="product-card-image"><img src={p.image||p.image_url||logo()} alt="" loading="lazy" onError={e=>{e.currentTarget.src=logo()}}/><div className="product-image-top"><span>{p.category||"Товар"}</span><button className={"favorite-sticker "+(isFavorite?"active":"")} onClick={e=>{e.stopPropagation();void onFavorite(p)}}>{isFavorite?"♥":"♡"}</button></div>{stock>0&&stock<=3&&<span className="stock-sticker">Осталось {stock}</span>}<span className="image-shade"/></div><div className="product-card-body"><h3>{p.title}</h3><div className="product-card-seller"><span className="seller-dot"/>{p.seller||"Продавец"}</div><div className="product-card-footer"><strong>{money(Number(p.price_minor??0),p.currency)}</strong><span className="card-open">Смотреть <i>↗</i></span></div></div></article>;
}

function ProductDetail({product:p,back,onFavorite,isFavorite}:{product:Product;back:()=>void;onFavorite:(p:Product)=>Promise<void>;isFavorite:boolean}){
 const message="Здравствуйте! Интересует товар «"+p.title+"» за "+money(Number(p.price_minor??0),p.currency)+".";
 return <div className="app"><main className="shell detail"><button className="icon-btn back" onClick={back}>←</button><div className="detail-image"><img src={p.image||p.image_url||logo()} alt={p.title} onError={e=>{e.currentTarget.src=logo()}}/></div><div className="row" style={{justifyContent:"space-between",alignItems:"center"}}><div><h1>{p.title}</h1><div className="seller">♙ {p.seller||"Продавец"}</div></div><button className={"favorite-sticker "+(isFavorite?"active":"")} onClick={()=>void onFavorite(p)}>{isFavorite?"♥":"♡"}</button></div><div className="price">{money(Number(p.price_minor??0),p.currency)}</div><div className="meta"><div>Наличие<b>{Number(p.available_stock??0)>0?"В наличии":"Нет"}</b></div><div>Получение<b>{p.fulfillment_type==="meeting"?"Встреча":"Самовывоз"}</b></div><div>Связь<b>Telegram</b></div></div><p className="desc">{p.description||"Описание товара уточняйте у продавца."}</p>{p.seller_username?<button className="primary wide sticky-buy" onClick={()=>openTelegram(p.seller_username,message)}>Написать продавцу в Telegram →</button>:<div className="empty-state"><b>Продавец не указал Telegram</b><span>Связаться с ним через Nookly сейчас нельзя.</span></div>}<p className="small" style={{marginTop:14}}>Nookly не участвует в переписке, оплате и передаче товара. Все условия покупатель и продавец согласовывают напрямую.</p></main></div>;
}

function Profile({user,favoritesCount,openFavorites,openSeller,openOnboard}:{user:User|null;favoritesCount:number;openFavorites:()=>void;openSeller:()=>void;openOnboard:()=>void}){
 const seller=user?.role==="seller"||user?.role==="admin";
 return <div className="profile-page"><div className="profile-card"><div className="row"><div className="avatar"><NooklyAvatar/></div><div><b>{user?.first_name||"Покупатель"}</b><div className="small">{seller?"Продавец":"Покупатель"}{user?.username?" · @"+user.username:""}</div></div></div><div className="menu"><button onClick={openFavorites}><span>Избранное</span><span>{favoritesCount} ›</span></button>{seller?<button onClick={openSeller}><span>Мои товары</span><span>›</span></button>:<button onClick={openOnboard}><span>Стать продавцом</span><span>Бесплатно ›</span></button>}<button onClick={()=>alert("Nookly — бесплатная площадка. Общение и сделки проходят напрямую между покупателем и продавцом в Telegram.")}><span>Как работает Nookly</span><span>›</span></button><button onClick={()=>window.open(new URL((process.env.GITHUB_PAGES==="true"?"/Chipok":"")+"/legal/terms.html",window.location.origin).toString(),"_blank")}><span>Пользовательское соглашение</span><span>↗</span></button><button onClick={()=>window.open(new URL((process.env.GITHUB_PAGES==="true"?"/Chipok":"")+"/legal/privacy.html",window.location.origin).toString(),"_blank")}><span>Политика конфиденциальности</span><span>↗</span></button></div></div></div>;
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
