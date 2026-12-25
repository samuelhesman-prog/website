// shared by the two games: the chosen look, the order of play, and remembering the place on this device
const Q=new URLSearchParams(location.search),root=document.documentElement;
const keep={get(k){try{return JSON.parse(localStorage.getItem('backroom.'+k))}catch{return null}},set(k,v){try{localStorage.setItem('backroom.'+k,JSON.stringify(v))}catch{}}};
const range=(a,b)=>Array.from({length:Math.max(0,b-a)},(_,i)=>a+i);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
