const $ = id => document.getElementById(id);
const cats = ['Food','Transport','Bills','Shopping','Fun','Other'];
const euro = n => new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR'}).format(n);
const d = new Date();
const today = new Date(d - d.getTimezoneOffset()*60000).toISOString().slice(0,10);
let items = [], editing = null;
try { items = JSON.parse(localStorage.getItem('expenses')) || []; } catch {}

cats.forEach(c => $('category').add(new Option(c)));
['All categories',...cats].forEach((c,i) => $('filter').add(new Option(c, i ? c : '')));
$('date').value = today;
$('month').value = today.slice(0,7);

function el(tag, text, cls){
  const e = document.createElement(tag);
  if (text) e.textContent = text;
  if (cls) e.className = cls;
  return e;
}
function save(){
  try { localStorage.setItem('expenses', JSON.stringify(items)); } catch {}
  render();
}
function reset(){
  editing = null;
  $('form').reset();
  $('date').value = today;
  $('save').textContent = 'Add expense';
  $('cancel').hidden = true;
}
function render(){
  const month = $('month').value, cat = $('filter').value;
  const shown = items
    .filter(x => (!month || x.date.startsWith(month)) && (!cat || x.category === cat))
    .sort((a,b) => b.date.localeCompare(a.date));
  const total = shown.reduce((s,x) => s + x.amount, 0);
  $('total').textContent = euro(total);
  $('label').textContent = 'Spent' + (cat ? ' on ' + cat.toLowerCase() : '') + (month ? ' in ' + month : ' overall');

  $('bars').replaceChildren(...cats.map(c => {
    const sum = shown.filter(x => x.category === c).reduce((s,x) => s + x.amount, 0);
    if (!sum) return '';
    const row = el('div','','bar'), head = el('div'), fill = el('span','','fill');
    head.append(el('span',c), el('span',euro(sum)));
    fill.style.width = (sum/total*100) + '%';
    row.append(head, fill);
    return row;
  }));

  $('list').replaceChildren(...shown.map(x => {
    const li = el('li'), info = el('p', x.name);
    info.append(el('small', x.category + ', ' + x.date));
    const edit = el('button','Edit'), del = el('button','Delete','del');
    edit.onclick = () => {
      editing = x.id;
      ['name','amount','category','date'].forEach(k => $(k).value = x[k]);
      $('save').textContent = 'Save changes';
      $('cancel').hidden = false;
      $('name').focus();
    };
    del.onclick = () => {
      if (del.textContent === 'Delete') { del.textContent = 'Confirm delete'; return; }
      items = items.filter(i => i.id !== x.id);
      if (editing === x.id) reset();
      save();
    };
    li.append(info, el('strong', euro(x.amount)), edit, del);
    return li;
  }));
  if (!shown.length) $('list').append(el('li','No expenses here yet. Add one above.'));
}
$('form').onsubmit = e => {
  e.preventDefault();
  const item = {id: editing || Date.now(), name: $('name').value.trim(), amount: Number($('amount').value), category: $('category').value, date: $('date').value};
  items = editing ? items.map(i => i.id === editing ? item : i) : [...items, item];
  $('month').value = item.date.slice(0,7);
  $('filter').value = '';
  reset();
  save();
};
$('cancel').onclick = reset;
$('month').onchange = $('filter').onchange = render;
render();
