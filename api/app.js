'use strict';

const ru = new URLSearchParams(location.search).get('lang') === 'ru';
const lang = ru ? 'ru' : 'en';
const local = pair => pair[ru ? 1 : 0];
const text = (en, russian) => ru ? russian : en;
const groups = {
  kernel: text('Kernel', 'Ядро'),
  machines: text('State machines', 'Автоматы'),
  events: text('Events', 'События'),
  timers: text('Timers', 'Таймеры'),
  time: text('Time and durations', 'Время и интервалы'),
  profile: text('Profiling and tests', 'Профилирование и тесты'),
  types: text('Types', 'Типы данных'),
  config: text('Configuration', 'Настройки сборки'),
  ring: text('Ring buffer', 'Кольцевой буфер'),
  queue: text('Queue', 'Очередь'),
  division: text('Unsigned division', 'Беззнаковое деление')
};
const modules = {
  ring: 'modules/buffers/fsm_ring_buffer.h',
  queue: 'modules/buffers/fsm_queue.h',
  division: 'udiv.h'
};
const topics = [...guides, ...reference];
const byId = new Map(topics.map(item => [item.id, item]));
const query = document.querySelector('#query');
const clear = document.querySelector('#clear');
const aside = document.querySelector('aside');
const toggle = document.querySelector('#toggle');
const catalog = document.querySelector('#catalog');
const article = document.querySelector('#entry');
const feedback = document.querySelector('#feedback');
const mobile = matchMedia('(max-width: 790px)');
const defaultId = 'first-steps';
const icon = name => `<svg aria-hidden="true"><use href="#${name}-icon"/></svg>`;
const label = item => item.title ? local(item.title) : item.id + (item.signature ? '()' : '');
const contract = document.querySelector('#contract');

document.documentElement.lang = lang;
const docsTitle = text('Documentation', 'Документация');
document.querySelector('#title').textContent = docsTitle;
document.querySelector('#home-docs').textContent = docsTitle;
document.querySelector('#toggle span').textContent = text('Contents', 'Разделы');
query.placeholder = text('Search docs', 'Поиск по документации');
query.setAttribute('aria-label', query.placeholder);
clear.setAttribute('aria-label', text('Clear search', 'Очистить поиск'));
document.querySelector(`[hreflang="${lang}"]`).setAttribute('aria-current', 'true');
if (ru) {
  document.querySelector('meta[name=description]').content = 'Документация КАОС. Первый автомат для STM32F407 со светодиодом и кнопкой, перенос ядра на другой микроконтроллер и справочник по API.';
  document.querySelector('.brand').href = '../?lang=ru';
  document.querySelector('.site').setAttribute('aria-label', 'Навигация');
  document.querySelector('#examples').href = '../?lang=ru#kaos-examples';
  document.querySelector('#examples').textContent = 'Примеры';
  document.querySelector('#home-docs').href = '?lang=ru';
  contract.href = '../contract/?lang=ru';
  contract.textContent = 'Контракт';
}

function escapeHtml(value) {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

// Backticks mark C identifiers in the bilingual reference.
function inline(value, current) {
  return escapeHtml(value).replace(/\`([^\`]+)\`/g, (_, name) => {
    const id = name.replace(/\(\)$/, '');
    const code = '<code>' + name + '</code>';
    return id !== current && byId.get(id)?.group ? `<a href="#${id}">${code}</a>` : code;
  });
}

function highlight(source) {
  const token = /\/\*[\s\S]*?\*\/|\/\/[^\n]*|[a-zA-Z_]\w*|\b\d+[uUlL]*\b/g;
  return escapeHtml(source).replace(token, (part, index, code) => {
    let kind;
    if (part.startsWith('/')) kind = 'comment';
    else if (/_t$|^(static|inline|const|unsigned|char|void|bool|typedef|struct|enum|if|else|return)$/.test(part)) kind = 'kind';
    else if (code[index + part.length] === '(') kind = 'fn';
    else if (/^\d|^([A-Z_]+|true|false)$/.test(part)) kind = 'value';
    else return part;
    return `<span class="${kind}">${part}</span>`;
  });
}

function tool(action, title) {
  return `<button class="tool" type="button" data-copy="${action}" aria-label="${title}" title="${title}">${icon(action)}</button>`;
}

function snippet(source, format = 'c') {
  const signature = format === 'signature';
  const title = signature ? text('Copy signature', 'Скопировать сигнатуру') : text('Copy code', 'Скопировать код');
  let code;
  if (signature) {
    // Keep a parameter and its type together when the prototype wraps.
    code = source.match(/^[^(]+\(|[^,]+, |[^,]+$/g).map(part =>
      `<span class="part">${highlight(part)}</span>`).join('');
  } else {
    code = format === 'shell' ? escapeHtml(source) : highlight(source);
  }
  return `<div class="code"><pre class="${signature ? 'signature' : ''}"><code>${code}</code></pre>${tool('copy', title)}</div>`;
}

function definitions(title, rows, current) {
  if (!rows.length) return '';
  const width = Math.max(12, ...rows.map(([term]) => term.length - 2)) * 8;
  return `<h3>${title}</h3><dl style="--term:min(${width}px, 48%)">` +
    rows.map(([term, en, russian]) => `<div><dt>${inline(term, current)}</dt><dd>${inline(text(en, russian), current)}</dd></div>`).join('') +
    '</dl>';
}

function costNote(item) {
  if (item.id === 'add_timers') return text(
    'K is the number of timers to start and T is the size of the pool. Allocation continues from the last slot found.',
    'K — число таймеров в группе, T — число слотов в пуле. Поиск каждого следующего слота продолжается с места предыдущего выделения.');
  if (item.cost.includes('N')) {
    const limits = text('N counts state machine slots and T counts timer slots.', 'N — число слотов автоматов, T — число слотов таймеров.');
    return item.id === 'start_fsm' ? limits : limits + text(' Worst case per pass, excluding application code.', ' Худший случай за проход без кода приложения.');
  }
  if (item.cost.includes('/32')) return text('With T timer slots, allocation checks at most ⌈T/32⌉ bitmap words.', 'Если в пуле T таймеров, при поиске свободного слота ядро проверит не более ⌈T/32⌉ слов битовой карты.');
  if (item.cost.includes('T')) return text('T is the number of timer slots (FSM_TIMER_COUNT).', 'T — число слотов таймеров (FSM_TIMER_COUNT).');
  return '';
}

function functionDetails(item) {
  const params = Object.entries(item.params).map(([key, pair]) => ['`' + key + '`', ...pair]);
  const info = costNote(item);
  return `<div class="tags">
      <span class="tag context">${local(item.context)}</span>
      <span class="tag cost" title="${text('Algorithmic complexity', 'Алгоритмическая сложность')}">${item.cost}</span>
    </div>
    ${snippet(item.signature, 'signature')}
    <p class="interrupt">${inline(local(item.irq), item.id)}</p>
    ${info ? `<p class="info">${info}</p>` : ''}
    ${definitions(text('Parameters', 'Параметры'), params, item.id)}
    ${definitions(text('Return value', 'Возвращаемое значение'), item.returns, item.id)}`;
}

function exampleHint(item) {
  if (item.group === 'config') return text('Use the same value for the kernel and application.', 'Собирайте ядро и приложение с одинаковым значением.');
  if (!item.signature || item.id.endsWith('_init')) return '';
  if (item.group === 'ring') return text('Assumes an initialized byte buffer `ring`.', 'В примере `ring` — уже инициализированный буфер.');
  if (item.group === 'queue') return text('Assumes a queue `queue` of `uint32_t` values.', 'В примере `queue` — очередь значений типа `uint32_t`.');
  if (item.id === 'add_timers') return text(
    'Define `FSM_Link` and two distinct events, `Poll` and `Timeout`, in `fsm_instance.h`. Register `FSM_Link` before calling `start_monitor()`. The example needs two free slots.',
    'Задайте `FSM_Link` и два разных события `Poll` и `Timeout` в `fsm_instance.h`. Перед вызовом `start_monitor()` зарегистрируйте `FSM_Link`. Понадобятся два свободных слота.');
  if (item.example.includes('FSM_Sensor')) return text('The application defines `FSM_Sensor` in `fsm_instance.h`.', 'Идентификатор `FSM_Sensor` задаётся в `fsm_instance.h` приложения.');
  if (item.example.includes('FSM_Uart')) return text('Define `FSM_Uart` and `TxComplete` in `fsm_instance.h`.', 'Имена `FSM_Uart` и `TxComplete` задаются в `fsm_instance.h`.');
  return '';
}

function renderGuide(item) {
  const paragraph = pair => inline(local(pair), item.id);
  const content = item.blocks.map(block => {
    if (block.diagram) return block.diagram();
    if (block.heading) return `<h3>${local(block.heading)}</h3>`;
    if (block.details) return `<details><summary>${local(block.details)}${icon('chevron')}</summary>
      <p>${paragraph(block.body)}</p>${snippet(block.code)}</details>`;
    if (block.code) return snippet(block.code);
    if (block.shell) return snippet(block.shell, 'shell');
    if (block.checks) return '<ul>' + block.checks.map(pair => `<li>${paragraph(pair)}</li>`).join('') + '</ul>';
    if (block.note) return `<p class="note">${paragraph(block.note)}</p>`;
    return `<p>${paragraph(block)}</p>`;
  });
  const links = item.links.map(([url, en, russian]) => {
    const href = Array.isArray(url) ? local(url) : url;
    const external = href.startsWith('https:') ? ' target="_blank" rel="noopener"' : '';
    return `<li><a href="${href}"${external}>${text(en, russian)}</a></li>`;
  });
  article.innerHTML = `<div class="guide">
    <div class="meta">${label(item)}</div>
    <div class="title"><h2 id="name">${local(item.heading)}</h2>${tool('link', text('Copy link', 'Скопировать ссылку'))}</div>
    <p class="lead">${paragraph(item.summary)}</p>
    ${content.join('')}
    <h3>${text('See also', 'См. также')}</h3>
    <ul class="see">${links.join('')}</ul>
  </div>`;
}

function renderEntry(item) {
  const {id, group} = item;
  const instance = id === 'fsm_id_t' || id === 'fsm_event_t';
  const file = instance ? 'example/posix/fsm_instance.h' : modules[group] || (group === 'config' ? 'fsm_config.h' : 'fsm.h');
  const heading = group === 'config' ? text('Default', 'По умолчанию') :
    item.signature || instance ? text('Example', 'Пример') : text('Declaration', 'Объявление');
  const hint = exampleHint(item);
  const links = item.see.map(other => `<li><a href="#${other}"><code>${label(byId.get(other))}</code></a></li>`);
  const guide = guides.find(entry => entry.id === (item.guide || group));
  if (guide) links.unshift(`<li><a href="#${guide.id}">${label(guide)} →</a></li>`);
  article.innerHTML = `
    <div class="meta">
      <span>${groups[group]}</span>
      <a href="https://github.com/kaos-rt/kaos-rt/blob/main/${file}" target="_blank" rel="noopener">${file.split('/').pop()} ↗</a>
    </div>
    <div class="title"><h2 id="name">${label(item)}</h2>${tool('link', text('Copy link', 'Скопировать ссылку'))}</div>
    <p class="lead">${inline(local(item.summary), id)}</p>
    ${item.signature ? functionDetails(item) : ''}
    <p class="note">${inline(local(item.note), id)}</p>
    <h3>${heading}</h3>
    ${hint ? `<p class="example-hint">${inline(hint, id)}</p>` : ''}
    ${snippet(item.example)}
    ${item.fields ? definitions(text('Fields', 'Поля'), item.fields, id) : ''}
    ${item.initializer ? `<h3>${text('Timer initializer in C17', 'Как задать таймер в C17')}</h3>
      ${snippet(item.initializer)}
      <p class="note">${inline(local(item.explanation), id)}</p>` : ''}
    <h3>${text('See also', 'См. также')}</h3>
    <ul class="see">${links.join('')}</ul>
    ${item.srs ? `<p class="source"><a href="${contract.href}#kaos-srs-${item.srs}">${contract.textContent} · KAOS-SRS-${item.srs} →</a></p>` : ''}`;
}

function selected() {
  const hash = location.hash.slice(1);
  return byId.get(hash || defaultId);
}

function normalize(value) {
  return value.toLowerCase().replaceAll('ё', 'е').replace(/[()]/g, '').trim();
}

// Index symbolic values too, so a caller can look up an error from the debugger.
const searchIndex = new Map(topics.map(item => {
  if (item.title) {
    const terms = [item.id, label(item), local(item.heading), local(item.summary), item.keywords];
    return [item.id, normalize(terms.join(' '))];
  }
  const fields = [item.signature, item.example, local(item.note), ...(item.returns || []).map(row => row[0])];
  const symbols = fields.join(' ').match(/\bFSM_[A-Z0-9_]+\b/g) || [];
  const members = (item.fields || []).map(([field]) => field);
  const terms = [item.id, groups[item.group], local(item.summary), ...members, ...symbols];
  return [item.id, normalize(terms.join(' '))];
}));

function renderCatalog() {
  const filter = normalize(query.value);
  const words = filter.split(/\s+/);
  const current = selected();
  const matches = item => !filter || words.every(word => searchIndex.get(item.id).includes(word));
  const link = item => `<a href="#${item.id}" ${item === current ? 'aria-current="page"' : ''}>${label(item)}</a>`;
  let html = guides.filter(matches).map(link).join('');
  let section;
  for (const [group, title] of Object.entries(groups)) {
    const items = reference.filter(item => item.group === group && matches(item));
    if (!items.length) continue;
    const heading = modules[group] ? text('Modules', 'Модули') : text('API reference', 'Справочник API');
    if (section !== heading) {
      html += `<p class="divider">${heading}</p>`;
      section = heading;
    }
    const open = filter || current?.group === group;
    html += `<details ${open ? 'open' : ''}><summary>${title}${icon('chevron')}</summary>${items.map(link).join('')}</details>`;
  }
  catalog.innerHTML = html || `<p class="empty">${text('No matches. Try “timer” or “event”.', 'Ничего не найдено. Попробуйте «таймер» или «event».')}</p>`;
  clear.hidden = !query.value;
  document.querySelector('kbd').hidden = !clear.hidden;
  catalog.scrollTop = 0;
  if (!filter) revealCurrent();
}

function revealCurrent() {
  const current = catalog.querySelector('[aria-current]');
  if (!current) return;
  const row = current.getBoundingClientRect();
  const area = catalog.getBoundingClientRect();
  if (row.bottom > area.bottom || row.top < area.top)
    catalog.scrollTop += row.top - area.top - area.height / 2;
}

function fitCatalog() {
  const viewport = window.visualViewport;
  const bottom = viewport ? viewport.height + viewport.offsetTop : window.innerHeight;
  const top = catalog.getBoundingClientRect().top;
  catalog.style.setProperty('--room', Math.max(80, bottom - top - 20) + 'px');
}

function setOpen(open) {
  aside.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  toggle.querySelector('use').setAttribute('href', open ? '#close-icon' : '#list-icon');
  if (open) {
    fitCatalog();
    if (!query.value) revealCurrent();
  }
}

function navigate(focus) {
  const current = selected();
  const hash = current ? '#' + current.id : '';
  document.querySelector('[hreflang=en]').href = './' + hash;
  document.querySelector('[hreflang=ru]').href = '?lang=ru' + hash;
  setOpen(false);
  query.value = '';
  renderCatalog();
  if (current) {
    document.title = `${current.heading ? local(current.heading) : label(current)} — ${docsTitle} — KAOS-RT`;
    if (current.title) renderGuide(current);
    else renderEntry(current);
  } else {
    document.title = `${docsTitle} — KAOS-RT`;
    article.innerHTML = `<h2 id="name">${text('Entry not found', 'Статья не найдена')}</h2>
      <p class="note">${text('Search by name or start with', 'Воспользуйтесь поиском или начните с')} <a href="#append_event">append_event()</a>.</p>`;
  }
  if (focus) {
    article.focus({preventScroll: true});
    window.scrollTo(0, 0);
  }
}

toggle.addEventListener('click', () => setOpen(!aside.classList.contains('open')));
window.visualViewport?.addEventListener('resize', () => {
  if (aside.classList.contains('open')) fitCatalog();
});
mobile.addEventListener('change', () => setOpen(false));
query.addEventListener('focus', () => { if (mobile.matches) setOpen(true); });
query.addEventListener('input', () => {
  renderCatalog();
  if (mobile.matches) setOpen(true);
});
clear.addEventListener('click', () => {
  query.value = '';
  renderCatalog();
  query.focus();
});

document.addEventListener('keydown', event => {
  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
  if (event.key === '/' && event.target !== query) {
    event.preventDefault();
    query.focus();
    query.select();
  } else if (event.key === 'Escape' && (aside.contains(event.target) || aside.classList.contains('open'))) {
    event.preventDefault();
    if (query.value) clear.click();
    else {
      setOpen(false);
      if (mobile.matches) toggle.focus();
      else query.blur();
    }
  } else if (event.target === query && ['Enter', 'ArrowDown'].includes(event.key)) {
    event.preventDefault();
    const filter = normalize(query.value);
    const items = [...catalog.querySelectorAll('a')];
    const match = items.find(link => normalize(link.textContent) === filter)
      || items.find(link => normalize(link.textContent).includes(filter)) || items[0];
    if (match && event.key === 'Enter') match.click();
    else if (match) {
      match.closest('details')?.setAttribute('open', '');
      match.focus();
    }
  }
});

document.addEventListener('click', event => {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  if (!aside.contains(event.target)) setOpen(false);
  const link = event.target.closest('a[href^="#"]');
  if (link && link.hash === location.hash) {
    event.preventDefault();
    navigate(true);
  }
});

article.addEventListener('click', async event => {
  const button = event.target.closest('[data-copy]');
  if (!button) return;
  const isLink = button.dataset.copy === 'link';
  const value = isLink ? new URL('#' + selected().id, location.href).href : button.previousElementSibling.textContent;
  try {
    await navigator.clipboard.writeText(value);
    button.classList.add('done');
    button.innerHTML = icon('ok');
    feedback.textContent = text('Copied', 'Скопировано');
    setTimeout(() => {
      button.classList.remove('done');
      button.innerHTML = icon(button.dataset.copy);
      feedback.textContent = '';
    }, 1500);
  } catch {
    window.prompt(text('Copy the selected text', 'Скопируйте выделенный текст'), value);
  }
});

window.addEventListener('hashchange', () => navigate(true));
navigate(false);
