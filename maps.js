/* In-app mobile browsers may block Google pages inside frames. Open the saved Maps link there. */
(() => {
'use strict';
const boot=JSON.parse(document.getElementById('boot').textContent);if(boot.mode!=='invitation')return;
const media=matchMedia('(max-width: 767px), (pointer: coarse)');
const mobile=()=>media.matches||/Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
function mount(){
 for(const container of document.querySelectorAll('.venue-map')){
  const mode=mobile()?'external':'embedded';if(container.dataset.mapMode===mode)continue;
  container.dataset.mapMode=mode;container.replaceChildren();
  const jp=boot.language==='jp';
  if(mode==='external'){
   const card=document.createElement('div');card.className='mobile-map-card';
   const pin=document.createElement('span');pin.className='map-location-pin';pin.setAttribute('aria-hidden','true');
   pin.innerHTML='<svg viewBox="0 0 32 40" fill="none"><path d="M16 37S3 23 3 15a13 13 0 1 1 26 0c0 8-13 22-13 22Z" stroke="currentColor" stroke-width="2"/><circle cx="16" cy="15" r="4" stroke="currentColor" stroke-width="2"/></svg>';
   const title=document.createElement('strong');title.textContent='Google Maps';
   const description=document.createElement('p');description.textContent=jp?'下のボタンからGoogleマップを開き、会場までの経路をご確認ください。':'Nhấn nút bên dưới để mở vị trí và chỉ đường trên Google Maps.';
   card.append(pin,title,description);container.append(card);
  }else{
   const frame=document.createElement('iframe');frame.title=jp?'会場の地図':'Bản đồ địa điểm cưới';frame.loading='lazy';frame.referrerPolicy='no-referrer-when-downgrade';
   frame.src=container.dataset.mapSrc;container.append(frame);
  }
 }
}
document.addEventListener('wedding:render',mount);
if(media.addEventListener)media.addEventListener('change',mount);else media.addListener(mount);
mount();
})();
