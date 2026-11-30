(() => {
 'use strict';
 const form=document.querySelector('#contact-form');if(!form)return;
 const phone=form.elements.phone,email=form.elements.email,preference=form.elements.contactPreference,status=document.querySelector('#contact-status');
 function requiredFields(){const byEmail=preference.value==='email';phone.required=!byEmail;email.required=byEmail;phone.setAttribute('aria-required',String(!byEmail));email.setAttribute('aria-required',String(byEmail));document.querySelector('#contact-email-required').textContent=byEmail?' *':'';document.querySelector('#contact-phone-required').textContent=byEmail?'':' *';}
 preference.addEventListener('change',requiredFields);requiredFields();
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const button=form.querySelector('[type="submit"]'),data=new FormData(form),get=k=>String(data.get(k)||'').trim();
  const payload={type:'contact',name:get('name'),email:get('email'),phone:get('phone'),contactPreference:get('contactPreference'),message:get('message'),consent:data.get('consent')==='on',website:get('website')};
  if(!payload.name||!payload.message){status.textContent='Please enter your name and message.';status.focus();return;}
  button.disabled=true;status.textContent='Sending your message…';
  try{
   const base=String(window.APP_CONFIG?.API_BASE||'https://changerealty-api-production.up.railway.app').replace(/\/$/,'');
   const response=await fetch(base+'/api/inquiries',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload),signal:AbortSignal.timeout(20000)});
   let result;try{result=await response.json()}catch{throw Error('We couldn’t confirm delivery. Please call or text 519-588-8088 before submitting again.');}
   if(!response.ok||result.ok!==true)throw Error(result.error||'Your message could not be sent. Please call or text 519-588-8088.');
   form.reset();requiredFields();status.textContent='Thank you! Your message has been sent to Mike. He’ll reply using your preferred contact method.';
  }catch(error){status.textContent=error.name==='TimeoutError'||error instanceof TypeError?'We couldn’t confirm delivery. Please call or text 519-588-8088 before submitting again.':error.message||'Unable to send. Please call or text 519-588-8088.';}
  finally{button.disabled=false;status.focus();}
 });
})();
