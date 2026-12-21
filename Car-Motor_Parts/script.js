const $ = id => document.getElementById(id);
const V='VW Golf', A='Audi A4', B='BMW 3 Series', M='Mercedes C-Class', all=[V,A,B,M];
const icons = {
  Filters:'<rect x="24" y="14" width="48" height="68" rx="8"/><path d="M36 26v44M48 26v44M60 26v44"/>',
  Timing:'<circle cx="28" cy="48" r="18"/><circle cx="72" cy="48" r="12"/><path d="M28 30L72 36M28 66L72 60"/>',
  Ignition:'<path d="M40 8h16v18H40zM34 26h28v22H34zM40 48h16v22H40zM48 70v10h10"/>',
  Cooling:'<circle cx="48" cy="48" r="36"/><circle cx="48" cy="48" r="7"/><path d="M48 41q-4-22 14-24M55 48q22-4 24 14M48 55q4 22-14 24M41 48q-22 4-24-14"/>',
  Gaskets:'<rect x="8" y="28" width="80" height="40" rx="14"/><circle cx="30" cy="48" r="10"/><circle cx="66" cy="48" r="10"/>'
};
const colors = {Filters:'#ffc83d',Timing:'#ff8a65',Ignition:'#8fd3ff',Cooling:'#9be3b0',Gaskets:'#c9b8ff'};
const parts = [
  ['FL-101','Oil filter','Filters',9,all],['FL-214','Air filter','Filters',14,[V,A]],
  ['TM-330','Timing belt kit','Timing',89,[V,A]],['TM-355','Timing chain kit','Timing',145,[B,M]],
  ['IG-040','Spark plugs, set of 4','Ignition',28,all],['IG-072','Ignition coil','Ignition',36,[V,B]],
  ['CL-510','Water pump','Cooling',54,all],['GS-700','Head gasket set','Gaskets',67,[V,M]]
];
let cat = 'All';
const cart = {};

function renderGrid(){
  const car = $('car').value;
  const list = parts.filter(p => (!car || p[4].includes(car)) && (cat==='All' || p[2]===cat));
  $('grid').innerHTML = list.map(([id,name,c,price,fits]) => `
    <article><div class="art" style="--c:${colors[c]}"><svg viewBox="0 0 96 96" aria-hidden="true">${icons[c]}</svg></div>
    <div class="info"><h3>${name}</h3><small>${id}. Fits ${fits.join(', ')}</small>
    <div class="buy">€${price}<button data-add="${id}" aria-label="Add ${name}">Add</button></div></div></article>`).join('')
    || '<p>No parts listed for this car in that category. Try another category.</p>';
}
function renderCats(){
  $('cats').innerHTML = ['All',...Object.keys(icons)].map(c => `<button data-cat="${c}" aria-pressed="${c===cat}">${c}</button>`).join('');
}
function renderCart(){
  const lines = parts.filter(p => cart[p[0]]);
  $('count').textContent = lines.reduce((n,p) => n+cart[p[0]], 0);
  if(!lines.length){ $('cart').innerHTML = '<p>Your order is empty. Add a part above.</p>'; return; }
  const total = lines.reduce((n,p) => n+cart[p[0]]*p[3], 0);
  const msg = ['Hello, I would like to order:', ...lines.map(p => `${cart[p[0]]} x ${p[1]} (${p[0]})`),
    `Car: ${$('car').value || 'not selected'}`, `Total: €${total}`].join('\n');
  $('cart').innerHTML = lines.map(([id,name,,price]) => `
    <div class="line"><span>${name}</span><button data-less="${id}" aria-label="Remove one ${name}">−</button>${cart[id]}
    <button data-add="${id}" aria-label="Add one ${name}">+</button><b>€${cart[id]*price}</b></div>`).join('')
    + `<h3>Total €${total}</h3><textarea id="msg" rows="${lines.length+3}" readonly aria-label="Order message">${msg}</textarea><button id="copy">Copy message</button>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('button');
  if(!b) return;
  const {add, less, cat:c} = b.dataset;
  if(add){ cart[add] = (cart[add]||0)+1; renderCart(); if(b.closest('article')) b.textContent = `Added (${cart[add]})`; }
  if(less){ cart[less]--; renderCart(); }
  if(c){ cat = c; renderCats(); renderGrid(); }
  if(b.id==='copy'){
    try{ await navigator.clipboard.writeText($('msg').value); b.textContent='Copied'; }
    catch{ $('msg').select(); b.textContent='Press Ctrl+C to copy'; }
  }
});
$('car').onchange = () => { renderGrid(); renderCart(); };

// Engine: four pistons driven by one crank angle
const X = [65,155,245,335], phase = [0,Math.PI,Math.PI,0];
$('engine').innerHTML = '<rect x="10" y="286" width="380" height="14" rx="7" fill="#0b1240"/>' + X.map(x => `
  <rect x="${x-36}" y="20" width="72" height="180" rx="8" fill="#0b1240"/>
  <circle class="fire" cx="${x}" cy="42" r="20" fill="#ffc83d"/>
  <line class="rod" stroke="#aab3d6" stroke-width="12" stroke-linecap="round"/>
  <g class="piston"><rect x="${x-32}" width="64" height="48" rx="6" fill="#eef0f2"/><path d="M${x-32} 10h64M${x-32} 19h64" stroke="#1b2f8a" stroke-width="3"/></g>
  <circle cx="${x}" cy="255" r="14" fill="#ff4b1f"/><circle class="pin" r="10" fill="#ffc83d"/>`).join('');
const q = s => [...document.querySelectorAll(s)];
const rods=q('.rod'), pistons=q('.piston'), pins=q('.pin'), fires=q('.fire');
let angle = .9, last = 0;
function draw(){
  X.forEach((x,i) => {
    const a = angle+phase[i], px = x+28*Math.sin(a), py = 255-28*Math.cos(a);
    const y = py - Math.sqrt(110*110-(px-x)**2);
    pistons[i].setAttribute('transform', `translate(0 ${y-24})`);
    rods[i].setAttribute('x1',x); rods[i].setAttribute('y1',y);
    rods[i].setAttribute('x2',px); rods[i].setAttribute('y2',py);
    pins[i].setAttribute('cx',px); pins[i].setAttribute('cy',py);
    fires[i].style.opacity = Math.max(0, Math.cos((angle - [0,3,1,2][i]*Math.PI)/2))**20;
  });
}
if(matchMedia('(prefers-reduced-motion: reduce)').matches) $('rev').value = 0;
function tick(t){
  angle += Math.min(t-last,50) * $('rev').value * .0012; last = t;
  draw(); requestAnimationFrame(tick);
}
renderCats(); renderGrid(); renderCart(); requestAnimationFrame(tick);
