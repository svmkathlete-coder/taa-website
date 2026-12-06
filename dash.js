(function(){
  var sb=document.querySelector('.sidebar'); if(!sb) return;
  var b=document.createElement('button'); b.type='button'; b.className='dash-menu'; b.setAttribute('aria-label','Menu'); b.innerHTML='&#9776;';
  var sc=document.createElement('div'); sc.className='dash-scrim';
  b.onclick=function(){ sb.classList.toggle('collapsed'); };
  sc.onclick=function(){ sb.classList.remove('collapsed'); };
  sb.addEventListener('click',function(e){ if(window.innerWidth<=900 && e.target.closest('.nav-item')) sb.classList.remove('collapsed'); });
  // On narrow screens the side menu is hidden, and Logout sits inside it; keep a Log out button in view.
  var lo=document.createElement('button'); lo.type='button'; lo.className='dash-logout'; lo.textContent='Log out';
  lo.onclick=function(){ if(window.TAA_AUTH && window.TAA_AUTH.logout) window.TAA_AUTH.logout(); };
  sb.parentNode.insertBefore(b,sb.nextSibling); sb.parentNode.insertBefore(sc,b.nextSibling); sb.parentNode.insertBefore(lo,sc.nextSibling);
})();
