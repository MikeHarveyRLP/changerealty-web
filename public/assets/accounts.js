(() => {
 'use strict';
 const cfg=window.APP_CONFIG||{},status=document.querySelector('#account-status');
 function say(message){if(status)status.textContent=message;}
 const ready=/^https:\/\/[a-z0-9-]+\.supabase\.co$/.test(cfg.SUPABASE_URL||'')&&Boolean(cfg.SUPABASE_ANON_KEY)&&window.supabase;
 if(!ready){say('Client sign-in is being prepared. You can still browse properties and connect with Mike.');return;}
 const client=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{flowType:'pkce',detectSessionInUrl:true,persistSession:true,autoRefreshToken:true}});
 const listingKey=new URLSearchParams(location.search).get('key');
 const searchKeys=new Set(['mode','minPrice','maxPrice','city','q','searchScope','bedrooms','bathrooms','buildingType','beds','baths','propertyType','minBeds','minBaths']);
 function searchQuery(raw){const clean=new URLSearchParams();for(const [k,v]of new URLSearchParams(raw))if(searchKeys.has(k)&&v.length<=300)clean.set(k,v);return clean.toString();}
 const isMap=['/map','/map.html'].includes(location.pathname);
 const saveParent=isMap?document.querySelector('.search-actions'):document.querySelector('.topbar-actions');
 let saveButton,saveStatus;
 if(saveParent&&(isMap||/^[\w-]{1,100}$/.test(listingKey||''))){saveButton=document.createElement('button');saveButton.type='button';saveButton.className='save-item-button';saveButton.textContent=isMap?'Save search':'Save listing';saveStatus=document.createElement('span');saveStatus.className='save-item-status';saveStatus.setAttribute('role','status');saveParent.append(saveButton,saveStatus);saveButton.addEventListener('click',async()=>{saveButton.disabled=true;try{const {data:{user},error}=await client.auth.getUser();if(error||!user){const pending=isMap?{type:'search',query:searchQuery(location.search)}:{type:'listing',key:listingKey};sessionStorage.setItem('cr-pending-save',JSON.stringify(pending));location.assign('/account.html');return;}await save(user,isMap?{type:'search',query:searchQuery(location.search)}:{type:'listing',key:listingKey});saveStatus.textContent='Saved to your account.';}catch{saveStatus.textContent='Could not save. Please try again.';}finally{saveButton.disabled=false}});}
 async function save(user,item){
  if(item.type==='listing'){if(!/^[\w-]{1,100}$/.test(item.key||''))throw Error('Invalid listing');const {error}=await client.from('client_saved_listings').upsert({user_id:user.id,listing_key:item.key},{onConflict:'user_id,listing_key',ignoreDuplicates:true});if(error)throw error;}
  else if(item.type==='search'){const query=searchQuery(item.query||'');const {error}=await client.from('client_saved_searches').insert({user_id:user.id,name:'Property search — '+new Date().toLocaleDateString('en-CA'),query});if(error)throw error;}
 }
 if(!status)return;
 const form=document.querySelector('#account-signin'),dashboard=document.querySelector('#account-dashboard');
 form.addEventListener('submit',async e=>{e.preventDefault();const button=form.querySelector('button');button.disabled=true;try{const email=document.querySelector('#account-email').value.trim();const {error}=await client.auth.signInWithOtp({email,options:{emailRedirectTo:location.origin+'/account.html'}});if(error)throw error;say('Check your email for a sign-in link. Open it in this browser to continue.');}catch{say('We couldn’t send the sign-in link. Please wait a minute and try again.');}finally{button.disabled=false}});
 document.querySelector('#account-signout').addEventListener('click',async()=>{const {error}=await client.auth.signOut();if(error){say('Could not sign out. Please try again.');return;}dashboard.hidden=true;form.hidden=false;say('You are signed out.');});
 function element(tag,text){const el=document.createElement(tag);el.textContent=text;return el;}
 async function load(user){
  const listings=await client.from('client_saved_listings').select('listing_key,created_at').order('created_at',{ascending:false}).limit(100);
  const searches=await client.from('client_saved_searches').select('id,name,query,created_at').order('created_at',{ascending:false}).limit(100);
  if(listings.error||searches.error)throw Error('Could not load saved items');
  for(const [selector,rows,table]of [['#saved-listings',listings.data,'client_saved_listings'],['#saved-searches',searches.data,'client_saved_searches']]){
   const parent=document.querySelector(selector);parent.replaceChildren();if(!rows.length){parent.append(element('p',table==='client_saved_listings'?'No saved listings yet.':'No saved searches yet.'));continue;}
   for(const row of rows){const wrap=element('div','');wrap.className='saved-item';const link=element('a',table==='client_saved_listings'?'View saved property':row.name);link.href=table==='client_saved_listings'?'/listing.html?key='+encodeURIComponent(row.listing_key):'/map?'+searchQuery(row.query);const remove=element('button','Remove');remove.type='button';remove.addEventListener('click',async()=>{remove.disabled=true;const field=table==='client_saved_listings'?'listing_key':'id';const {error}=await client.from(table).delete().eq('user_id',user.id).eq(field,row[field]);if(error){say('Could not remove this item.');remove.disabled=false;}else{await load(user);}});wrap.append(link,remove);parent.append(wrap);}
  }
 }
 let rendering=false;
 async function render(){if(rendering)return;rendering=true;try{const {data:{user}}=await client.auth.getUser();if(!user){form.hidden=false;dashboard.hidden=true;say('Enter your email to sign in or create your account.');return;}form.hidden=true;dashboard.hidden=false;document.querySelector('#account-email-display').textContent='Signed in as '+user.email;const pending=sessionStorage.getItem('cr-pending-save');if(pending){await save(user,JSON.parse(pending));sessionStorage.removeItem('cr-pending-save');}await load(user);say('Your saved properties and searches are ready.');}catch{say('Your account could not load. Please try refreshing the page.');}finally{rendering=false}}
 render();client.auth.onAuthStateChange(event=>{if(event==='SIGNED_IN')setTimeout(render,0);});
})();
