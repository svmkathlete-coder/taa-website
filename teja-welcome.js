/* Welcome film on the home page: full film once every 7 days, the short version on a new visit,
   and nothing at all when someone comes back to the home page during the same visit. */
(function(){
  'use strict';
  var BASE='media/teja/welcome/';
  var KEY='taaIntroSeen',WEEK=7*864e5;
  var q=location.search,mode='full',last=0;
  try{if(window.matchMedia&&matchMedia('(prefers-reduced-motion: reduce)').matches)return}catch(e){}
  try{last=+localStorage.getItem(KEY)||0}catch(e){}
  if(last&&Date.now()-last<WEEK)mode='quick';
  if(/[?&]intro=1\b/.test(q))mode='full';
  if(/[?&]intro=quick\b/.test(q))mode='quick';
  if(/[?&]intro=0\b/.test(q))return;
  var forced=/[?&]intro=(1|quick)\b/.test(q);
  try{if(!forced&&sessionStorage.getItem('taaIntroThisVisit'))return;sessionStorage.setItem('taaIntroThisVisit','1')}catch(e){}
  if(!document.body)return;

  var timers=[],root=document.createElement('div'),vid,done=false,shown=0;
  function later(f,m){timers.push(setTimeout(f,m))}
  function finish(){
    if(done)return;done=true;timers.forEach(clearTimeout);
    root.classList.add('out');
    document.documentElement.style.overflow='';
    setTimeout(function(){if(root.parentNode)root.parentNode.removeChild(root)},2400);
  }
  var quick=(mode==='quick');
  root.className='tj';root.setAttribute('role','dialog');root.setAttribute('aria-label','Welcome to Telangana Athletics Association');
  root.innerHTML='<canvas class="tj-bg" width="64" height="36" aria-hidden="true"></canvas><video muted playsinline preload="auto" poster="'+BASE+(quick?'qposter.jpg':'poster.jpg')+'"><source src="'+BASE+'intro.mp4'+(quick?'#t=4.2':'')+'" type="video/mp4"></video>'
   +'<div class="tj-shine"></div>'
   +(quick?'':'<button type="button" class="tj-btn tj-snd" aria-label="Turn sound on">Sound on</button>')
   +'<button type="button" class="tj-btn tj-skip">Skip</button>'
   +'<div class="tj-words"><img class="tj-logo" src="'+BASE+'logo-round.png" alt="" aria-hidden="true"><span class="tj-hi">Welcome</span><span class="tj-to">to</span>'
   +'<span class="tj-nm" aria-label="Telangana Athletics Association"><span class="tj-n1" aria-hidden="true">TELANGANA</span><span class="tj-n2" aria-hidden="true"><i></i>Athletics Association<i></i></span></span></div>';
  document.documentElement.style.overflow='hidden';
  document.body.appendChild(root);
  var n1=root.querySelector('.tj-n1');
  n1.innerHTML=n1.textContent.split('').map(function(c,i){return '<b style="--i:'+i+'">'+c+'</b>'}).join('');
  root.addEventListener('click',finish);
  document.addEventListener('keydown',function(e){if(e.key==='Escape')finish()});
  vid=root.querySelector('video');
  /* WELCOME TO arrives with the namaskar sparkles; the logo and name land with the folded-arms pose */
  var T1=8.6,T2=9.4,T3=11.3,QS=quick?4.2:0;
  /* return visits start at the namaskar; the film stays hidden until it is there, even if the seek is late */
  function qseek(){try{if(vid.currentTime<QS-0.3)vid.currentTime=QS}catch(e){}}
  if(quick){if(vid.readyState>=1)qseek();vid.addEventListener('loadedmetadata',qseek);vid.addEventListener('playing',qseek)}
  /* Wide laptop screens: the backdrop beside the film is a live, blurred copy of the film itself */
  var bg=root.querySelector('.tj-bg'),bx=bg.getContext('2d');
  function paintBg(){
    if(done)return;
    if(getComputedStyle(bg).display!=='none'&&vid.readyState>=2){
      var vw=root.clientWidth,vh=root.clientHeight,W=vid.videoWidth||1280,H=vid.videoHeight||720,ar=vw/vh;
      var sh=Math.min(H,W/ar),sw=sh*ar;
      try{bx.drawImage(vid,(W-sw)/2,0,sw,sh,0,0,64,36)}catch(e){}
    }
    requestAnimationFrame(paintBg);
  }
  requestAnimationFrame(paintBg);
  /* Tall phone screens only show a slice of the wide film, so follow Teja across the frame */
  var CX=[0.469,0.468,0.468,0.468,0.467,0.467,0.466,0.466,0.465,0.464,0.463,0.462,0.460,0.458,0.455,0.451,0.447,0.442,0.437,0.431,0.424,0.416,0.408,0.400,0.392,0.384,0.376,0.369,0.362,0.356,0.350,0.346,0.342,0.339,0.336,0.334,0.334,0.336,0.339,0.344,0.349,0.355,0.359,0.363,0.365,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366,0.366];
  function follow(){
    if(done)return;
    var vw=root.clientWidth,vh=root.clientHeight,wd=vh*16/9;
    if(wd>vw*1.15&&vh>vw){
      var i=Math.max(0,Math.min(CX.length-1,vid.currentTime*10)),a=Math.floor(i),b=Math.min(CX.length-1,a+1),c=CX[a]+(CX[b]-CX[a])*(i-a);
      var pp=(c*wd-vw/2)/(wd-vw);pp=Math.max(0,Math.min(1,pp));
      vid.style.objectPosition=(pp*100).toFixed(1)+'% 50%';
    }
    requestAnimationFrame(follow);
  }
  requestAnimationFrame(follow);
  var sb=root.querySelector('.tj-snd');
  if(sb)sb.addEventListener('click',function(e){e.stopPropagation();vid.muted=!vid.muted;this.textContent=vid.muted?'Sound on':'Sound off'});
  vid.addEventListener('timeupdate',function(){var t=vid.currentTime;
    if(t>=T1&&shown<1){shown=1;root.classList.add('s1')}
    if(t>=T2&&shown<2){shown=2;root.classList.add('s2')}
    if(t>=T3&&shown<3){shown=3;root.classList.add('s3')}});
  /* start the fade while the film is still moving, so it melts into the page */
  vid.addEventListener('timeupdate',function(){if(vid.duration&&vid.currentTime>=vid.duration-2.3){root.classList.add('s1','s2','s3');finish()}});
  vid.addEventListener('ended',function(){root.classList.add('s1','s2','s3');finish()});
  vid.addEventListener('error',finish);
  function showv(){if(vid.currentTime>=QS-0.3)root.classList.add('on')}
  vid.addEventListener('timeupdate',showv);
  vid.addEventListener('playing',function(){
    showv();
    if(!quick){try{localStorage.setItem(KEY,String(Date.now()))}catch(e){}}
  });
  var p=vid.play();if(p&&p.catch)p.catch(finish);
  /* if the film has not started within 4 seconds (slow network), let the visitor in */
  later(function(){if(!root.classList.contains('on'))finish()},4000);
  /* safety net */
  later(finish,16000);
})();
