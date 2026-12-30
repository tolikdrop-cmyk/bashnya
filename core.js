/* Общее для всех игр: звук, случайные числа по зерну, персонажи, тексты */
window.Games={};
window.Core=(()=>{
  const $=i=>document.getElementById(i);
  const box=s=>({get(k){try{return s().getItem(k)}catch{return null}},set(k,v){try{s().setItem(k,v)}catch{}}});
  const store=box(()=>localStorage),tab=box(()=>sessionStorage);
  const esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
  const plural=(n,a,b,c)=>{const d=n%10,h=n%100;return n+' '+(d===1&&h!==11?a:d>1&&d<5&&(h<12||h>14)?b:c)};
  const rng=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
  let ac=null,mute=store.get('domik-mute')==='1';
  const tone=(fr,t=.14,type='triangle',v=.16,at=0)=>{
    if(mute||!ac)return;const o=ac.createOscillator(),q=ac.createGain(),s=ac.currentTime+at;
    o.type=type;o.frequency.setValueAtTime(fr,s);q.gain.setValueAtTime(v,s);q.gain.exponentialRampToValueAtTime(.001,s+t);
    o.connect(q).connect(ac.destination);o.start(s);o.stop(s+t)};
  addEventListener('pointerdown',()=>{try{ac??=new (window.AudioContext||window.webkitAudioContext)();if(ac.state!=='running')ac.resume().catch(()=>{})}catch{}},true);
  const chord=()=>[0,4,7,12].forEach((k,i)=>tone(392*2**(k/12),.35,'triangle',.15,i*.13));
  /* персонажи */
  const NM=['Кот','Лиса','Мишка','Лягушка','Зайка','Панда','Хрюша','Цыплёнок'],BG=['#19bfae','#ffc72c','#ff7db6','#9670f2','#3f8efc','#5fcb58','#ff9130','#ff5a52'];
  const eyes=(x=11,y=34,c='#33204a')=>`<circle cx="${32-x}" cy="${y}" r="3.6" fill="${c}"/><circle cx="${32+x}" cy="${y}" r="3.6" fill="${c}"/>`;
  const nose='<path d="M29 41h6l-3 4z" fill="#e0405f"/><path d="M32 45q-1 5-6 4M32 45q1 5 6 4" fill="none" stroke="#33204a" stroke-width="2" stroke-linecap="round"/>';
  const head=(c,y=37)=>`<ellipse cx="32" cy="${y}" rx="22" ry="19" fill="${c}"/>`;
  const F=[
    '<path d="M12 32 13 10 28 21zM52 32 51 10 36 21z" fill="#ff9130"/><path d="M16 24 17 16 23 21zM48 24 47 16 41 21z" fill="#ffc9d6"/>'+head('#ff9130')+'<path d="M29 18h6l-3 9zM21 21l5-1-1 7zM43 21l-5-1 1 7z" fill="#dc6c10"/>'+eyes()+nose,
    '<path d="M10 32 10 7 29 21zM54 32 54 7 35 21z" fill="#f2632a"/><path d="M14 23 14 14 21 20zM50 23 50 14 43 20z" fill="#33204a"/>'+head('#f2632a')+'<path d="M10 38Q20 34 32 46 44 34 54 38 50 56 32 56 14 56 10 38z" fill="#fff"/>'+eyes()+'<circle cx="32" cy="45" r="4" fill="#33204a"/>',
    '<circle cx="14" cy="20" r="9" fill="#a5683f"/><circle cx="50" cy="20" r="9" fill="#a5683f"/><circle cx="14" cy="20" r="4.500" fill="#e9b88d"/><circle cx="50" cy="20" r="4.500" fill="#e9b88d"/>'+head('#a5683f')+'<ellipse cx="32" cy="46" rx="11" ry="8" fill="#f0cda6"/>'+eyes()+'<ellipse cx="32" cy="42" rx="4" ry="3" fill="#33204a"/>',
    '<circle cx="18" cy="20" r="10" fill="#5fcb58"/><circle cx="46" cy="20" r="10" fill="#5fcb58"/>'+head('#5fcb58',39)+'<circle cx="18" cy="19" r="6.500" fill="#fff"/><circle cx="46" cy="19" r="6.500" fill="#fff"/>'+eyes(14,20)+'<path d="M18 42q14 12 28 0" fill="none" stroke="#1f7a35" stroke-width="3" stroke-linecap="round"/><circle cx="15" cy="40" r="3.500" fill="#ff9db0"/><circle cx="49" cy="40" r="3.500" fill="#ff9db0"/>',
    '<ellipse cx="21" cy="15" rx="7" ry="15" fill="#fff"/><ellipse cx="43" cy="15" rx="7" ry="15" fill="#fff"/><ellipse cx="21" cy="15" rx="3" ry="10" fill="#ffb3c6"/><ellipse cx="43" cy="15" rx="3" ry="10" fill="#ffb3c6"/>'+head('#fff',40)+eyes(10,37)+'<g transform="translate(0 2)">'+nose+'</g>',
    '<circle cx="14" cy="20" r="9" fill="#33204a"/><circle cx="50" cy="20" r="9" fill="#33204a"/>'+head('#fff')+'<ellipse cx="21" cy="34" rx="7" ry="8" fill="#33204a" transform="rotate(20 21 34)"/><ellipse cx="43" cy="34" rx="7" ry="8" fill="#33204a" transform="rotate(-20 43 34)"/>'+eyes(11,33,'#fff')+'<ellipse cx="32" cy="44" rx="4" ry="3" fill="#33204a"/>',
    '<path d="M11 28 12 11 27 20zM53 28 52 11 37 20z" fill="#f56e95"/>'+head('#ff9db8')+eyes(12,32)+'<ellipse cx="32" cy="43" rx="9" ry="7" fill="#f56e95"/><circle cx="28.500" cy="43" r="2" fill="#8c2347"/><circle cx="35.500" cy="43" r="2" fill="#8c2347"/>',
    '<path d="M32 19q-7-10-1-13 1 5 2 5 4-6 6-3-1 6-7 11z" fill="#ff9130"/>'+head('#ffd83c')+eyes()+'<path d="M24 41 32 37 40 41 32 48z" fill="#ff7a1c"/>'
  ];
  const face=k=>'<svg class="face" viewBox="0 0 64 64" aria-hidden="true">'+(F[k]||F[0])+'</svg>';
  return{$,store,tab,esc,plural,rng,tone,chord,face,NM,BG,get mute(){return mute},setMute(v){mute=v;store.set('domik-mute',v?'1':'0')}};
})();
