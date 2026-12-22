import { useEffect, useState } from 'react';
import { ArrowLeft, Pencil, Trash2, Save, Inbox } from 'lucide-react';
import { supabase } from './lib/supabase';

const empty = { title:'', description:'', property_type:'house', listing_type:'sale', price:'', currency:'ETB', city:'Addis Ababa', neighborhood:'', address:'', bedrooms:'', bathrooms:'', area_sqm:'', status:'draft', featured:false };

function getChallengeCountdown(){
 const parts=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Addis_Ababa',year:'numeric',month:'2-digit',day:'2-digit'}).formatToParts(new Date());
 const part=(type)=>parts.find(x=>x.type===type)?.value;
 const today=Date.UTC(Number(part('year')),Number(part('month'))-1,Number(part('day')));
 const start=Date.UTC(2026,11,23);
 const end=Date.UTC(2027,0,22);
 const remaining=Math.max(0,Math.min(30,Math.round((end-today)/86400000)));
 const started=today>=start;
 const finished=today>end;
 return {remaining,started,finished};
}

export default function AdminPanel({ onBack, notify }) {
 const countdown=getChallengeCountdown();
 const [items,setItems]=useState([]), [inquiries,setInquiries]=useState([]), [tab,setTab]=useState('properties'), [form,setForm]=useState(empty), [editing,setEditing]=useState(null), [photo,setPhoto]=useState(null), [busy,setBusy]=useState(false), [notificationPermission,setNotificationPermission]=useState(typeof Notification==='undefined'?'unsupported':Notification.permission);
 async function refresh(){
  const p=await supabase.from('properties').select('*,property_images(id,storage_path,alt_text)').order('created_at',{ascending:false});
  if(p.error)notify(p.error.message);else setItems(p.data||[]);
  const q=await supabase.from('inquiries').select('id,name,email,phone,message,status,created_at,property_id').order('created_at',{ascending:false});
  if(q.error)notify(q.error.message);else setInquiries(q.data||[]);
 }
 useEffect(()=>{refresh()},[]);
 useEffect(()=>{const check=()=>{const parts=new Intl.DateTimeFormat('en-GB',{timeZone:'Africa/Addis_Ababa',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date());const hour=Number(parts.find(x=>x.type==='hour')?.value);const minute=Number(parts.find(x=>x.type==='minute')?.value);const day=new Intl.DateTimeFormat('en-CA',{timeZone:'Africa/Addis_Ababa',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());if('Notification' in window&&hour===17&&minute===0&&Notification.permission==='granted'&&localStorage.getItem('melaku-countdown-notified')!==day){new Notification('Melaku Homes countdown',{body:`${getChallengeCountdown().remaining} days remaining. Keep moving forward!`,icon:'/favicon.svg'});localStorage.setItem('melaku-countdown-notified',day)}};check();const timer=setInterval(check,30000);return()=>clearInterval(timer)},[]);
 async function enableBrowserNotifications(){if(!('Notification' in window)){notify('This browser does not support notifications.');return}const permission=await Notification.requestPermission();setNotificationPermission(permission);notify(permission==='granted'?'Browser reminders enabled. Keep this website open around 11:00 AM Ethiopian time for the daily notification.':'Notification permission was not granted.');}
 function edit(p){setEditing(p.id);setForm({...empty,...p,price:String(p.price??''),bedrooms:String(p.bedrooms??''),bathrooms:String(p.bathrooms??''),area_sqm:String(p.area_sqm??'')});setPhoto(null);window.scrollTo({top:0,behavior:'smooth'})}
 function reset(){setEditing(null);setForm(empty);setPhoto(null)}
 async function save(e){
  e.preventDefault();if(photo&&(photo.size>5*1024*1024||!['image/jpeg','image/png','image/webp'].includes(photo.type))){notify('Use a JPG, PNG or WebP image no larger than 5 MB.');return;}setBusy(true);
  const user=(await supabase.auth.getUser()).data.user;
  const payload={...form,price:Number(form.price),bedrooms:form.bedrooms?Number(form.bedrooms):null,bathrooms:form.bathrooms?Number(form.bathrooms):null,area_sqm:form.area_sqm?Number(form.area_sqm):null,...(!editing?{created_by:user?.id}:{})};
  delete payload.property_images;delete payload.id;delete payload.created_at;delete payload.updated_at;
  const result=editing?await supabase.from('properties').update(payload).eq('id',editing).select('id').single():await supabase.from('properties').insert(payload).select('id').single();
  if(result.error){notify(result.error.message);setBusy(false);return}
  const id=result.data.id;
  let message=editing?'Property updated.':'Property created.';
  if(photo){
   const oldPaths=editing?(items.find(x=>x.id===id)?.property_images||[]).map(x=>x.storage_path).filter(Boolean):[];
   const ext=photo.name.split('.').pop().toLowerCase(), path=id+'/'+Date.now()+'.'+ext;
   const up=await supabase.storage.from('property-images').upload(path,photo,{upsert:false,contentType:photo.type});
   if(up.error)message+=' Image upload failed: '+up.error.message;
   else {const removed=await supabase.from('property_images').delete().eq('property_id',id);const ins=removed.error?{error:removed.error}:await supabase.from('property_images').insert({property_id:id,storage_path:path,alt_text:form.title,display_order:0});if(ins.error){message+=' Image record failed: '+ins.error.message;await supabase.storage.from('property-images').remove([path]);}else if(oldPaths.length)await supabase.storage.from('property-images').remove(oldPaths)}
  }
  notify(message);reset();await refresh();setBusy(false);
 }
 async function remove(p){if(!confirm('Delete '+p.title+'?'))return;const paths=(p.property_images||[]).map(x=>x.storage_path).filter(Boolean);const {error}=await supabase.from('properties').delete().eq('id',p.id);if(error){notify(error.message);return;}if(paths.length){const cleanup=await supabase.storage.from('property-images').remove(paths);if(cleanup.error)notify('Property deleted, but one or more image files could not be removed: '+cleanup.error.message);else notify('Property and its images deleted.')}else notify('Property deleted.');await refresh()}
 async function updateInquiry(id,status){const {error}=await supabase.from('inquiries').update({status}).eq('id',id);notify(error?.message||'Inquiry updated.');if(!error)refresh()}
 return <main className="admin-page">
  <div className="admin-head"><button className="outline" onClick={onBack}><ArrowLeft size={16}/> Website</button><div><p className="eyebrow">MELAKU HOMES MANAGEMENT</p><h1>Admin dashboard</h1><p className="muted">Manage property listings and customer inquiries.</p></div></div>
  <section className="challenge-card" aria-label="Melaku Homes challenge countdown">
   <div className="challenge-copy"><p className="eyebrow">30-DAY MELAKU HOMES COUNTDOWN</p><h2>{countdown.finished?'Challenge completed':countdown.started?'Good day, Mr. Melaku!':'Your challenge is coming soon'}</h2><p>{countdown.finished?'Your 30-day countdown has reached Day 0. Review your progress and celebrate the work completed.':countdown.started?'You have '+countdown.remaining+' days remaining. Keep moving forward with Melaku Homes.':'Your 30-day countdown begins on December 23, 2026.'}</p><small>December 23, 2026 – January 22, 2027 · Africa/Addis_Ababa</small></div>
   <div className="challenge-number"><strong>{countdown.remaining}</strong><span>DAYS REMAINING</span><small>{countdown.finished?'Day 0':countdown.started?'Day '+countdown.remaining:'30 days starts tomorrow'}</small></div>
  <div className="challenge-reminder"><span>Daily reminder: 05:00 PM Gregorian (11:00 Ethiopian time)</span><button className="outline" onClick={enableBrowserNotifications}>{notificationPermission==='granted'?'Browser notifications enabled':'Enable browser notifications'}</button><small>{notificationPermission==='granted'?'Browser permission granted. Keep this dashboard open at 05:00 PM Gregorian time.':notificationPermission==='denied'?'Notifications blocked in browser settings.':'Allow notifications to receive a reminder at 05:00 PM Gregorian time (11:00 Ethiopian time) while this dashboard is open.'}</small></div>
  </section>
  <div className="admin-tabs"><button className={tab==='properties'?'active':''} onClick={()=>setTab('properties')}>Properties ({items.length})</button><button className={tab==='inquiries'?'active':''} onClick={()=>setTab('inquiries')}><Inbox size={15}/> Inquiries ({inquiries.length})</button></div>
  {tab==='properties'&&<><form className="admin-form" onSubmit={save}><div className="admin-form-title"><h2>{editing?'Edit property':'Add a property'}</h2>{editing&&<button type="button" className="text-button" onClick={reset}>Cancel editing</button>}</div>
   <div className="admin-fields">
    <label>Property title<input required value={form.title} onChange={e=>setForm({...form,title:e.target.value})}/></label>
    <label>Property type<select value={form.property_type} onChange={e=>setForm({...form,property_type:e.target.value})}>{['house','apartment','condo','land','commercial','office','other'].map(x=><option key={x}>{x}</option>)}</select></label>
    <label>Listing type<select value={form.listing_type} onChange={e=>setForm({...form,listing_type:e.target.value})}><option value="sale">For sale</option><option value="rent">For rent</option></select></label>
    <label>Price (ETB)<input required type="number" min="0" value={form.price} onChange={e=>setForm({...form,price:e.target.value})}/></label>
    <label>City<input required value={form.city} onChange={e=>setForm({...form,city:e.target.value})}/></label>
    <label>Neighbourhood<input value={form.neighborhood} onChange={e=>setForm({...form,neighborhood:e.target.value})}/></label>
    <label>Bedrooms<input type="number" min="0" value={form.bedrooms} onChange={e=>setForm({...form,bedrooms:e.target.value})}/></label>
    <label>Bathrooms<input type="number" min="0" step="0.5" value={form.bathrooms} onChange={e=>setForm({...form,bathrooms:e.target.value})}/></label>
    <label>Area (m²)<input type="number" min="0" value={form.area_sqm} onChange={e=>setForm({...form,area_sqm:e.target.value})}/></label>
    <label>Listing status<select value={form.status} onChange={e=>setForm({...form,status:e.target.value})}><option value="draft">Draft</option><option value="published">Published</option><option value="sold">Sold</option><option value="rented">Rented</option></select></label>
    <label className="wide">Address<input value={form.address} onChange={e=>setForm({...form,address:e.target.value})}/></label>
    <label className="wide">Description<textarea rows="3" value={form.description||''} onChange={e=>setForm({...form,description:e.target.value})}/></label>
    <label className="wide">Property photo<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>setPhoto(e.target.files?.[0]||null)}/></label>
    <label className="check-label"><input type="checkbox" checked={form.featured} onChange={e=>setForm({...form,featured:e.target.checked})}/> Feature this listing</label>
   </div><button className="search-button" disabled={busy}><Save size={16}/>{busy?'Saving…':editing?'Save changes':'Create property'}</button></form>
   <div className="admin-list"><h2>Current listings</h2>{items.length===0&&<p className="muted">No properties yet. Add the first one above.</p>}{items.map(p=><div className="admin-property" key={p.id}><div><b>{p.title}</b><small>{p.city} · {p.listing_type} · {p.status}</small></div><div className="admin-row-actions"><button className="outline" onClick={()=>edit(p)}><Pencil size={15}/> Edit</button><button className="outline danger" onClick={()=>remove(p)}><Trash2 size={15}/> Delete</button></div></div>)}</div></>}
  {tab==='inquiries'&&<div className="admin-list"><h2>Customer inquiries</h2>{inquiries.length===0&&<p className="muted">No inquiries received yet.</p>}{inquiries.map(q=><article className="inquiry-card" key={q.id}><div className="inquiry-top"><b>{q.name}</b><select value={q.status} onChange={e=>updateInquiry(q.id,e.target.value)}><option value="new">New</option><option value="in_progress">In progress</option><option value="closed">Closed</option></select></div><p>{q.message}</p><small>{q.email} {q.phone&&' · '+q.phone} · {new Date(q.created_at).toLocaleString()}</small></article>)}</div>}
 </main>
}