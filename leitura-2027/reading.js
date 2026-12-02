const dates = Object.keys(plan);
const readingDays = dates.filter(day => plan[day].length);
const storageKey = 'biblia-2027-concluidas';
const currentDay = new Intl.DateTimeFormat('sv-SE', {timeZone:'America/Cuiaba', year:'numeric', month:'2-digit', day:'2-digit'}).format(new Date());
const defaultDay = currentDay < dates[0] ? dates[0] : currentDay > dates.at(-1) ? dates.at(-1) : currentDay;
const byId = id => document.getElementById(id);
const month = byId('month');
let selected = defaultDay;
let completed = new Set();

function storageUnavailable() {
  byId('storage-note').textContent = 'O navegador bloqueou o armazenamento. As marcações valem enquanto esta página estiver aberta.';
}

try {
  const saved = JSON.parse(localStorage.getItem(storageKey) || '[]');
  if (Array.isArray(saved)) completed = new Set(saved.filter(day => readingDays.includes(day)));
} catch {
  storageUnavailable();
}

const dateLabel = new Intl.DateTimeFormat('pt-BR', {weekday:'long', day:'numeric', month:'long', timeZone:'UTC'});
const monthLabel = new Intl.DateTimeFormat('pt-BR', {month:'long', timeZone:'UTC'});
for (let i = 0; i < 12; i++) {
  month.add(new Option(monthLabel.format(Date.UTC(2027,i,1)), String(i + 1).padStart(2,'0')));
}
month.value = selected.slice(5,7);
byId('today').hidden = !dates.includes(currentDay);
byId('today').onclick = () => selectDay(currentDay);
month.onchange = () => selectDay(dates.find(day => day.slice(5,7) === month.value));

function selectDay(day) {
  selected = day;
  month.value = day.slice(5,7);
  render();
}

function append(parent, tag, value, className) {
  const el = document.createElement(tag);
  el.textContent = value;
  if (className) el.className = className;
  parent.append(el);
  return el;
}

function render() {
  const reading = byId('reading');
  reading.replaceChildren();
  append(reading, 'p', dateLabel.format(new Date(selected)), 'selected');
  append(reading, 'p', plan[selected].join(' · ') || 'Domingo livre', 'passages');
  if (plan[selected].length) {
    const done = completed.has(selected);
    const action = append(reading, 'button', done ? 'Desmarcar leitura' : 'Marcar como lida', done ? 'done' : 'primary');
    action.onclick = () => {
      if (done) completed.delete(selected);
      else completed.add(selected);
      try { localStorage.setItem(storageKey, JSON.stringify([...completed])); }
      catch { storageUnavailable(); }
      render();
      reading.querySelector('button')?.focus();
    };
  }
  const progress = byId('progress');
  progress.max = readingDays.length;
  progress.value = completed.size;
  byId('progress-text').textContent = completed.size + ' de ' + readingDays.length + ' leituras concluídas (' + Math.floor(100 * completed.size / readingDays.length) + '%)';
  const list = byId('days');
  list.replaceChildren();
  for (const day of dates.filter(day => day.slice(5,7) === month.value)) {
    const row = append(list, 'div', '', 'row');
    const labels = append(row, 'div', '');
    append(labels, 'small', dateLabel.format(new Date(day)));
    append(labels, 'strong', plan[day].join(' · ') || 'Domingo livre');
    const button = append(row, 'button', completed.has(day) ? 'Lida' : day === selected ? 'Selecionada' : 'Ver', completed.has(day) ? 'done' : '');
    button.setAttribute('aria-label', 'Ver ' + dateLabel.format(new Date(day)) + (completed.has(day) ? ', leitura concluída' : ''));
    if (day === selected) button.setAttribute('aria-current', 'date');
    button.onclick = () => {
      selectDay(day);
      byId('reading-title').scrollIntoView({block:'center'});
      byId('reading-title').tabIndex = -1;
      byId('reading-title').focus({preventScroll:true});
    };
  }
}
render();
