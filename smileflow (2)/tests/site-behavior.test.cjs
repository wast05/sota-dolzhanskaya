const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const test = require('node:test');

const source = fs.readFileSync(path.join(__dirname, '..', 'main.js'), 'utf8');

function createElement(value = '', dataset = {}) {
  const listeners = {};
  const classes = new Set();
  return {
    value,
    dataset,
    textContent: '',
    href: '',
    options: [],
    listeners,
    classList: {
      add: (...names) => names.forEach((name) => classes.add(name)),
      remove: (...names) => names.forEach((name) => classes.delete(name)),
      toggle: (name, force) => force ? classes.add(name) : classes.delete(name),
      contains: (name) => classes.has(name),
    },
    addEventListener: (name, callback) => { listeners[name] = callback; },
    getAttribute: (name) => name === 'aria-expanded' ? 'false' : null,
    setAttribute: () => {},
    querySelector: () => null,
    querySelectorAll: () => [],
    replaceChildren: (...options) => {
      this.options = options;
    },
  };
}

function runPage({ instant, season = 'winter' }) {
  class FixedDate extends Date {
    constructor(...args) { super(...(args.length ? args : [instant])); }
  }
  const status = createElement('', { season });
  const statusTitle = createElement();
  const statusDetail = createElement();
  status.querySelector = (selector) => selector === '#live-status-title' ? statusTitle : statusDetail;
  const issue = createElement('Не включается');
  issue.options = [{ value: 'Не включается' }];
  issue.replaceChildren = (...options) => { issue.options = options; issue.value = options[0]?.value || ''; };
  const model = createElement('');
  const device = createElement('Телефон');
  const preview = createElement();
  const whatsapp = createElement();
  const sms = createElement();
  const form = createElement();
  const dialog = createElement();
  const menuToggle = createElement();
  const nav = createElement();
  const elements = new Map([
    ['#live-status', status], ['#problem-device', device], ['#problem-issue', issue],
    ['#device-model', model], ['#message-preview', preview], ['#message-whatsapp', whatsapp],
    ['#message-sms', sms], ['#message-builder', form], ['#service-dialog', dialog],
    ['#service-dialog-title', createElement()], ['#service-dialog-details', createElement()],
    ['.dialog-close', createElement()], ['.menu-toggle', menuToggle], ['.main-nav', nav],
  ]);
  const intervals = [];
  const document = {
    querySelector: (selector) => elements.get(selector) || null,
    querySelectorAll: () => [],
  };
  const window = {
    setInterval: (callback) => intervals.push(callback),
    matchMedia: () => ({ matches: true }),
  };
  const context = vm.createContext({
    document, window, Date: FixedDate, Intl, Set, Object, String, Number, encodeURIComponent,
    Option: class Option { constructor(text, value) { this.text = text; this.value = value; } },
  });
  vm.runInContext(source, context, { filename: 'main.js' });
  return { status, statusTitle, statusDetail, issue, model, device, preview, whatsapp, sms, intervals };
}

test('winter status reports open during Tuesday business hours in Moscow time', () => {
  const page = runPage({ instant: '2026-12-22T06:30:00Z' }); // 09:30 MSK, Tuesday
  assert.equal(page.statusTitle.textContent, 'Открыто · до 16:00');
  assert.match(page.statusDetail.textContent, /Зимний режим/);
  assert.equal(page.status.classList.contains('is-open'), true);
});

test('winter status skips Monday and reports the next opening', () => {
  const page = runPage({ instant: '2026-12-21T10:00:00Z' }); // 13:00 MSK, Monday
  assert.equal(page.statusTitle.textContent, 'Сейчас закрыто');
  assert.match(page.statusDetail.textContent, /Откроемся завтра в 09:00/);
  assert.equal(page.status.classList.contains('is-closed'), true);
});

test('summer status uses the daily 09:00–19:00 schedule', () => {
  const page = runPage({ instant: '2026-07-26T15:00:00Z', season: 'summer' }); // 18:00 MSK, Sunday
  assert.equal(page.statusTitle.textContent, 'Открыто · до 19:00');
  assert.match(page.statusDetail.textContent, /Летний режим/);
});

test('message builder updates both channels with the selected issue and model', () => {
  const page = runPage({ instant: '2026-12-22T06:30:00Z' });
  page.model.value = 'Pixel 8';
  page.model.listeners.input();
  assert.match(page.preview.textContent, /Телефон/);
  assert.match(page.preview.textContent, /Pixel 8/);
  assert.match(page.preview.textContent, /не включается/);
  assert.match(page.whatsapp.href, /^https:\/\/wa\.me\/79286618121\?text=/);
  assert.match(page.sms.href, /^sms:\+79286618121\?body=/);
  page.issue.value = 'Разбит экран';
  page.issue.listeners.change();
  assert.match(decodeURIComponent(page.whatsapp.href), /разбит экран/);
});
