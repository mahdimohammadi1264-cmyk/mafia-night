const $=id=>document.getElementById(id);let players=[],roomCode='';
const say=t=>$('message').textContent=t;
const makeCode=()=>Array.from({length:6},()=>'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[Math.floor(Math.random()*32)]).join('');
function render(){const n=Math.max(players.length,1);$('players').innerHTML=players.map((p,i)=>{const a=2*Math.PI*i/n-Math.PI/2,x=50+43*Math.cos(a),y=50+43*Math.sin(a);return `<div class="person" style="left:${x}%;top:${y}%"><div class="seat">${i+1}</div><div class="name">${p}</div></div>`}).join('');$('count').textContent=players.length+' بازیکن در اتاق آزمایشی';}
$('create').onclick=()=>{const name=$('nickname').value.trim();if(!name)return say('اول نام بازیکن را بنویس.');roomCode=makeCode();players=[name];$('codeLabel').textContent=roomCode;$('lobby').classList.remove('hidden');say('اتاق آزمایشی ساخته شد. این کد هنوز آنلاین و قابل‌اشتراک نیست.');render();};
$('join').onclick=()=>{const name=$('nickname').value.trim(),code=$('roomCode').value.trim().toUpperCase();if(!name||!code)return say('نام و کد اتاق را وارد کن.');if(code!==roomCode)return say('این نسخه فقط اتاق ساخته‌شده روی همین دستگاه را می‌شناسد.');if(!players.includes(name))players.push(name);$('lobby').classList.remove('hidden');render();};
$('addDemo').onclick=()=>{players.push('بازیکن '+(players.length+1));render();};
$('copy').onclick=async()=>{try{await navigator.clipboard.writeText(roomCode);say('کد کپی شد؛ یادآوری: این نسخه هنوز آنلاین نیست.')}catch{say('کد اتاق: '+roomCode)}};
