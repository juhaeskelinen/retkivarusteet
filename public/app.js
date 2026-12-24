const locale = 'fi-FI';
const integers = new Intl.NumberFormat(locale);
const grams = new Intl.NumberFormat(locale, { style: 'unit', unit: 'gram' });
const kilograms = new Intl.NumberFormat(locale, { style: 'unit', unit: 'kilogram', minimumFractionDigits: 2, maximumFractionDigits: 2 });
const euros = new Intl.NumberFormat(locale, { style: 'currency', currency: 'EUR' });
const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });

let items = [];
let byId = new Map();
let partsByWhole = new Map();
let loaded = false;
let editing = null;
let editorLinks = [];

const partsOf = item => partsByWhole.get(item.id) ?? [];
const allParts = item => partsOf(item).flatMap(part => [part, ...allParts(part)]);
const ownGrams = item => (item.weightGrams === null ? null : item.weightGrams * item.quantity);
const sum = values => values.reduce((total, value) => total + value, 0);

/** Weight of the item together with all its parts, or null when none of them has a weight. */
function totalGrams(item) {
  const known = [item, ...allParts(item)].map(ownGrams).filter(value => value !== null);
  return known.length ? sum(known) : null;
}

/** A weight can be entered on a whole or on its parts, so only an item covered by neither is missing one. */
function isWeightMissing(item) {
  if (item.weightGrams !== null || partsOf(item).length) return false;
  for (let container = byId.get(item.partOf); container; container = byId.get(container.partOf)) {
    if (container.weightGrams !== null) return false;
  }
  return true;
}

function pathOf(item) {
  const names = [];
  for (let current = item; current; current = byId.get(current.partOf)) names.unshift(current.name);
  return names.join(' › ');
}

function inTreeOrder(list = partsByWhole.get(null) ?? []) {
  return [...list]
    .sort((a, b) => collator.compare(a.name, b.name))
    .flatMap(item => [item, ...inTreeOrder(partsOf(item))]);
}

const columns = [
  { label: 'Nimi', value: item => item.name, name: true },
  { label: 'Kategoria', value: item => item.category },
  { label: 'Merkki / malli', value: item => item.brand },
  { label: 'Paino/kpl', value: item => item.weightGrams, format: grams.format, numeric: true },
  { label: 'Määrä', value: item => item.quantity, format: integers.format, numeric: true },
  { label: 'Paino yht.', value: totalGrams, format: grams.format, numeric: true, withParts: true },
  { label: 'Säilytyspaikka', value: item => item.location },
  { label: 'Hankittu', value: item => item.purchased, format: day => new Date(`${day}T00:00`).toLocaleDateString(locale) },
  { label: 'Hinta/kpl', value: item => item.price, format: euros.format, numeric: true },
  { label: 'Huomautukset', value: item => item.notes },
];

let sort = { column: columns[0], descending: false };

const element = id => document.getElementById(id);
const search = element('search');
const categoryFilter = element('category-filter');
const errorBox = element('error');
const table = element('items');
const headings = element('headings');
const rows = element('rows');
const empty = element('empty');
const summary = element('summary');
const editor = element('editor');
const form = element('editor-form');
const editorError = element('editor-error');
const editorSaved = element('editor-saved');
const saveAndNext = element('save-and-next');
const usedWithList = element('used-with');
const usedWithAdd = element('used-with-add');

async function api(method, path, body) {
  let response;
  try {
    response = await fetch(path, {
      method,
      headers: body ? { 'Content-Type': 'application/json' } : {},
      body: body ? JSON.stringify(body) : undefined,
    });
  } catch {
    throw new Error('Ohjelmaan ei saada yhteyttä. Onko se vielä käynnissä?');
  }
  if (response.status === 204) return null;
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.error ?? `Palvelin vastasi virheellä ${response.status}.`);
  return data;
}

function show(box, message) {
  box.textContent = message ?? '';
  box.hidden = !message;
}

function button(label, onClick) {
  const control = document.createElement('button');
  control.type = 'button';
  control.textContent = label;
  control.addEventListener('click', onClick);
  return control;
}

function iconButton(icon, meaning, onClick) {
  const control = button(icon, onClick);
  control.title = meaning;
  control.ariaLabel = meaning;
  return control;
}

const isBlank = value => value === null || value === '';

function compare(a, b) {
  const x = sort.column.value(a);
  const y = sort.column.value(b);
  // Items without a value stay last in both directions.
  if (isBlank(x) || isBlank(y)) return isBlank(x) - isBlank(y);
  const order = typeof x === 'number' ? x - y : collator.compare(x, y);
  return sort.descending ? -order : order;
}

/** Rows in display order: parts follow their whole, and each level is sorted on its own. */
function visibleRows() {
  const words = search.value.toLocaleLowerCase(locale).split(/\s+/).filter(Boolean);
  const category = categoryFilter.selectedIndex > 0 ? categoryFilter.value : null;
  const matches = item => {
    if (category !== null && item.category !== category) return false;
    const content = [item.name, item.category, item.brand, item.location, item.notes].join('\n').toLocaleLowerCase(locale);
    return words.every(word => content.includes(word));
  };

  const result = [];
  const addLevel = (list, depth, wholeMatches) => {
    for (const item of [...list].sort(compare)) {
      // The parts of a match are shown with it, and the wholes above a match are shown for context.
      const shownWithParts = wholeMatches || matches(item);
      if (shownWithParts || allParts(item).some(matches)) {
        result.push({ item, depth });
        addLevel(partsOf(item), depth + 1, shownWithParts);
      }
    }
  };
  addLevel(partsByWhole.get(null) ?? [], 0, false);
  return result;
}

function distinct(values) {
  return [...new Set(values)].sort(collator.compare);
}

function renderChoices() {
  const categories = distinct(items.map(item => item.category));
  const selected = categoryFilter.selectedIndex > 0 ? categoryFilter.value : null;
  categoryFilter.replaceChildren(
    new Option('Kaikki kategoriat', ''),
    ...categories.map(category => new Option(category || '(ei kategoriaa)', category)),
  );
  categoryFilter.selectedIndex = selected === null ? 0 : categories.indexOf(selected) + 1;

  element('categories').replaceChildren(...categories.filter(Boolean).map(category => new Option(category)));
  element('locations').replaceChildren(
    ...distinct(items.map(item => item.location)).filter(Boolean).map(location => new Option(location)),
  );
}

function renderHeadings() {
  headings.replaceChildren(
    ...columns.map(column => {
      const heading = document.createElement('th');
      if (column.numeric) heading.className = 'numeric';
      if (sort.column === column) heading.ariaSort = sort.descending ? 'descending' : 'ascending';
      heading.append(
        button(column.label, () => {
          sort = { column, descending: sort.column === column && !sort.descending };
          render();
        }),
      );
      return heading;
    }),
    document.createElement('th'),
  );
}

function renderRow({ item, depth }) {
  const row = document.createElement('tr');
  for (const column of columns) {
    const cell = row.insertCell();
    const value = column.value(item);
    if (column.numeric) cell.className = 'numeric';
    cell.textContent = isBlank(value) ? '' : column.format ? column.format(value) : value;

    if (column.name) {
      cell.className = depth ? 'name part' : 'name';
      cell.style.setProperty('--depth', depth);
      if (item.usedWith.length) {
        const links = document.createElement('small');
        links.textContent = `Käytetään yhdessä: ${item.usedWith.map(id => byId.get(id).name).join(', ')}`;
        cell.append(links);
      }
    }
    if (column.withParts && partsOf(item).length && value !== null) {
      cell.classList.add('with-parts');
      cell.title = 'Paino osineen';
    }
  }
  const actions = row.insertCell();
  actions.className = 'actions';
  actions.append(
    iconButton('+', 'Lisää osa', () => openEditor(null, { partOf: item.id })),
    iconButton('✎', 'Muokkaa', () => openEditor(item)),
    iconButton('✕', 'Poista', () => removeItem(item)),
  );
  return row;
}

function renderSummary(shown) {
  const pieces = sum(shown.map(item => item.quantity));
  const weight = sum(shown.map(item => ownGrams(item) ?? 0));
  const value = sum(shown.map(item => (item.price ?? 0) * item.quantity));
  const withoutWeight = shown.filter(isWeightMissing).length;
  const count = shown.length === items.length ? `${items.length}` : `${shown.length} / ${items.length}`;
  summary.textContent = [
    `${count} ${items.length === 1 ? 'varuste' : 'varustetta'}`,
    `${integers.format(pieces)} kpl`,
    kilograms.format(weight / 1000) + (withoutWeight ? ` (paino puuttuu: ${withoutWeight})` : ''),
    euros.format(value),
  ].join(' · ');
}

function render() {
  renderChoices();
  renderHeadings();
  const shown = visibleRows();
  rows.replaceChildren(...shown.map(renderRow));
  table.hidden = shown.length === 0;
  show(
    empty,
    !loaded || shown.length > 0 ? null
    : items.length === 0 ? 'Tietokanta on tyhjä. Aloita valitsemalla Lisää varuste.'
    : 'Haulla ei löytynyt varusteita.',
  );
  summary.hidden = !loaded;
  if (loaded) renderSummary(shown.map(row => row.item));
}

function setItems(list) {
  items = list;
  byId = new Map(items.map(item => [item.id, item]));
  partsByWhole = new Map();
  for (const item of items) {
    if (!partsByWhole.has(item.partOf)) partsByWhole.set(item.partOf, []);
    partsByWhole.get(item.partOf).push(item);
  }
}

async function load() {
  try {
    const data = await api('GET', 'api/items');
    setItems(data.items);
    loaded = true;
    element('data-file').textContent = data.dataFile;
    element('data-file-line').hidden = false;
    show(errorBox, null);
  } catch (error) {
    setItems([]);
    loaded = false;
    show(errorBox, error.message);
  }
  render();
}

/** Offers every item that the edited one could be a part of: not itself and not its own parts. */
function renderWholeChoices() {
  const excluded = new Set(editing ? [editing, ...allParts(editing)].map(item => item.id) : []);
  form.elements.namedItem('partOf').replaceChildren(
    new Option('(ei minkään osa)', ''),
    ...inTreeOrder().filter(item => !excluded.has(item.id)).map(item => new Option(pathOf(item), item.id)),
  );
}

function renderLinks() {
  usedWithList.replaceChildren(
    ...editorLinks.map(id => {
      const chip = document.createElement('span');
      chip.className = 'chip';
      const remove = button('×', () => {
        editorLinks = editorLinks.filter(other => other !== id);
        renderLinks();
      });
      remove.ariaLabel = `Poista ${byId.get(id).name}`;
      chip.append(pathOf(byId.get(id)), remove);
      return chip;
    }),
  );
  const taken = new Set([editing?.id, ...editorLinks]);
  usedWithAdd.replaceChildren(
    new Option('Lisää varuste…', ''),
    ...inTreeOrder().filter(item => !taken.has(item.id)).map(item => new Option(pathOf(item), item.id)),
  );
}

/**
 * Opens the form for editing an item, or for a new one. A new item can start as a part of the given whole
 * and in the given category, and the form can tell which item was saved just before it.
 */
function openEditor(item = null, { partOf = null, category = '', savedName = null } = {}) {
  editing = item;
  element('editor-title').textContent =
    item ? 'Muokkaa varustetta' : partOf ? `Lisää osa: ${byId.get(partOf).name}` : 'Lisää varuste';
  form.reset();
  renderWholeChoices();
  form.elements.namedItem('quantity').value = 1;
  form.elements.namedItem('category').value = category;
  form.elements.namedItem('partOf').value = partOf ?? '';
  if (item) {
    for (const [field, value] of Object.entries(item)) {
      const input = form.elements.namedItem(field);
      if (input) input.value = value ?? '';
    }
  }
  editorLinks = item ? [...item.usedWith] : [];
  renderLinks();
  saveAndNext.hidden = item !== null;
  show(editorSaved, savedName && `Tallennettu: ${savedName}`);
  show(editorError, null);
  if (!editor.open) editor.showModal();
  form.elements.namedItem('name').focus();
}

function readForm() {
  const value = field => form.elements.namedItem(field).value;
  const optionalNumber = field => (value(field) === '' ? null : Number(value(field)));
  return {
    name: value('name'),
    category: value('category'),
    brand: value('brand'),
    weightGrams: optionalNumber('weightGrams'),
    quantity: Number(value('quantity')),
    location: value('location'),
    purchased: value('purchased') || null,
    price: optionalNumber('price'),
    notes: value('notes'),
    partOf: optionalNumber('partOf'),
    usedWith: editorLinks,
  };
}

async function removeItem(item) {
  const parts = allParts(item).length;
  const question =
    parts === 0 ? `Poistetaanko ${item.name}?`
    : parts === 1 ? `Poistetaanko ${item.name} ja sen osa?`
    : `Poistetaanko ${item.name} ja sen ${parts} osaa?`;
  if (!confirm(question)) return;
  try {
    await api('DELETE', `api/items/${item.id}`);
  } catch (error) {
    show(errorBox, error.message);
    return;
  }
  await load();
}

form.addEventListener('submit', async event => {
  event.preventDefault();
  const item = readForm();
  const addNext = !editing && event.submitter === saveAndNext;
  try {
    if (editing) await api('PUT', `api/items/${editing.id}`, item);
    else await api('POST', 'api/items', item);
  } catch (error) {
    show(editorError, error.message);
    return;
  }
  if (!addNext) editor.close();
  await load();
  // The next item most often belongs to the same whole and category as the one just saved.
  if (addNext) {
    const partOf = byId.has(item.partOf) ? item.partOf : null;
    openEditor(null, { partOf, category: item.category, savedName: item.name.trim() });
  }
});

form.addEventListener('keydown', event => {
  if (event.key === 'Enter' && event.ctrlKey && !editing) {
    event.preventDefault();
    form.requestSubmit(saveAndNext);
  }
});

usedWithAdd.addEventListener('change', () => {
  if (!usedWithAdd.value) return;
  editorLinks.push(Number(usedWithAdd.value));
  renderLinks();
});

element('add').addEventListener('click', () => openEditor());
element('cancel').addEventListener('click', () => editor.close());
search.addEventListener('input', render);
categoryFilter.addEventListener('change', render);

await load();
