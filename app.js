'use strict';
/* Split Bill — UI layer. State lives in localStorage only; nothing is sent anywhere. */

const STORE_KEY = 'split-bill-v1';
const CURRENCIES = ['USD', 'EUR', 'GBP', 'JPY', 'KRW'];
const DEFAULT_CURRENCY = 'USD';

const I18N = {
  en: {
    tagline: 'Split group expenses fairly — no sign-up, no install.',
    people: 'People',
    addPersonPh: 'Name, e.g. Alex',
    add: 'Add',
    noPeople: 'Add at least 2 people to start.',
    addExpense: 'Add expense',
    expenseTitlePh: 'What was it for? e.g. Dinner',
    amountPh: 'Amount',
    paidBy: 'Paid by',
    splitAmong: 'Split among',
    addExpenseBtn: 'Add expense',
    expenses: 'Expenses',
    noExpenses: 'No expenses yet. Add the first one above.',
    totalSpent: 'Total spent',
    balances: 'Balances',
    settledUp: 'Everyone is settled up.',
    getsBack: 'gets back',
    owes: 'owes',
    settlePlan: 'Who pays whom',
    settledPlan: 'Nothing to settle — everyone is even.',
    exportJson: 'Export JSON',
    exportCsv: 'Export CSV',
    clearAll: 'Clear all',
    confirmClear: 'Delete all people and expenses?',
    needPeople: 'Add at least 2 people first.',
    needPayer: 'Choose who paid.',
    needParticipants: 'Choose at least one person to split among.',
    needAmount: 'Enter an amount greater than 0.',
    remove: 'Remove',
    delete: 'Delete',
    currency: 'Currency',
    language: 'Language',
    privacy: 'Your data never leaves this device. Everything is stored in your browser (localStorage) only.',
  },
  ja: {
    tagline: 'グループの出費を公平に割り勘 — 登録不要・インストール不要。',
    people: 'メンバー',
    addPersonPh: '名前（例：アレックス）',
    add: '追加',
    noPeople: 'まず2人以上メンバーを追加してください。',
    addExpense: '出費を追加',
    expenseTitlePh: '何の出費？（例：夕食）',
    amountPh: '金額',
    paidBy: '支払った人',
    splitAmong: '割り勘する人',
    addExpenseBtn: '出費を追加',
    expenses: '出費一覧',
    noExpenses: 'まだ出費がありません。上から追加してください。',
    totalSpent: '合計出費',
    balances: '残高',
    settledUp: '全員精算済みです。',
    getsBack: '受け取る',
    owes: '支払う',
    settlePlan: '誰が誰に払うか',
    settledPlan: '精算するものはありません — 全員イーブンです。',
    exportJson: 'JSONで保存',
    exportCsv: 'CSVで保存',
    clearAll: 'すべて消去',
    confirmClear: 'メンバーと出費をすべて削除しますか？',
    needPeople: 'まず2人以上メンバーを追加してください。',
    needPayer: '支払った人を選んでください。',
    needParticipants: '割り勘する人を1人以上選んでください。',
    needAmount: '0より大きい金額を入力してください。',
    remove: '削除',
    delete: '削除',
    currency: '通貨',
    language: '言語',
    privacy: 'データはこの端末から外に出ません。すべてブラウザ内（localStorage）にだけ保存されます。',
  },
};

let state = loadState();

function defaultState() {
  return { people: [], expenses: [], currency: DEFAULT_CURRENCY, lang: 'en' };
}

function loadState() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) return defaultState();
    const parsed = JSON.parse(raw);
    if (!parsed || !Array.isArray(parsed.people) || !Array.isArray(parsed.expenses)) return defaultState();
    return {
      people: parsed.people,
      expenses: parsed.expenses,
      currency: CURRENCIES.includes(parsed.currency) ? parsed.currency : DEFAULT_CURRENCY,
      lang: parsed.lang === 'ja' ? 'ja' : 'en',
    };
  } catch (_e) {
    return defaultState();
  }
}

function saveState() {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(state));
  } catch (_e) { /* storage full or unavailable — app still works in memory */ }
}

function uid() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
}

function t(key) {
  return (I18N[state.lang] && I18N[state.lang][key]) || I18N.en[key] || key;
}

function money(minor) {
  return window.splitBill.formatMoney(minor, state.currency, state.lang === 'ja' ? 'ja-JP' : 'en-US');
}

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}

function personName(id) {
  const p = state.people.find((x) => x.id === id);
  return p ? p.name : '?';
}

function render() {
  document.documentElement.lang = state.lang;
  document.querySelectorAll('[data-i18n]').forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => {
    el.placeholder = t(el.dataset.i18nPh);
  });
  document.getElementById('lang-toggle').textContent = state.lang === 'en' ? '日本語' : 'English';
  document.getElementById('currency').value = state.currency;
  renderPeople();
  renderExpenseForm();
  renderExpenses();
  renderSummary();
}

function renderPeople() {
  const list = document.getElementById('people-list');
  if (state.people.length === 0) {
    list.innerHTML = `<li class="muted">${esc(t('noPeople'))}</li>`;
  } else {
    list.innerHTML = state.people.map((p) => `
      <li class="chip">
        <span>${esc(p.name)}</span>
        <button type="button" data-remove-person="${p.id}" aria-label="${esc(t('remove'))} ${esc(p.name)}">✕</button>
      </li>`).join('');
  }
  list.querySelectorAll('[data-remove-person]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const id = btn.dataset.removePerson;
      state.people = state.people.filter((p) => p.id !== id);
      state.expenses = state.expenses.filter((e) => e.payerId !== id);
      state.expenses.forEach((e) => {
        e.participantIds = e.participantIds.filter((pid) => pid !== id);
      });
      state.expenses = state.expenses.filter((e) => e.participantIds.length > 0);
      saveState();
      render();
    });
  });
}

function renderExpenseForm() {
  const payerSel = document.getElementById('payer');
  payerSel.innerHTML = state.people.map((p) =>
    `<option value="${p.id}">${esc(p.name)}</option>`).join('');
  const box = document.getElementById('participants');
  box.innerHTML = state.people.map((p) => `
    <label class="check"><input type="checkbox" value="${p.id}" checked> ${esc(p.name)}</label>`).join('');
  document.getElementById('expense-form').style.display = state.people.length >= 2 ? '' : 'none';
  document.getElementById('expense-hint').style.display = state.people.length >= 2 ? 'none' : '';
}

function renderExpenses() {
  const list = document.getElementById('expense-list');
  if (state.expenses.length === 0) {
    list.innerHTML = `<li class="muted">${esc(t('noExpenses'))}</li>`;
  } else {
    list.innerHTML = state.expenses.map((e) => `
      <li class="expense">
        <div>
          <strong>${esc(e.title)}</strong>
          <span class="muted">${esc(money(e.amountMinor))} · ${esc(t('paidBy'))} ${esc(personName(e.payerId))}</span>
        </div>
        <button type="button" data-remove-expense="${e.id}">${esc(t('delete'))}</button>
      </li>`).join('');
  }
  list.querySelectorAll('[data-remove-expense]').forEach((btn) => {
    btn.addEventListener('click', () => {
      state.expenses = state.expenses.filter((e) => e.id !== btn.dataset.removeExpense);
      saveState();
      render();
    });
  });
}

function renderSummary() {
  const sb = window.splitBill;
  const balances = sb.computeBalances(state.people, state.expenses);
  const total = sb.totalSpent(state.expenses);
  document.getElementById('total-spent').textContent = money(total);

  const balList = document.getElementById('balance-list');
  const entries = Object.entries(balances).filter(([, v]) => v !== 0);
  if (entries.length === 0) {
    balList.innerHTML = `<li class="muted">${esc(t('settledUp'))}</li>`;
  } else {
    balList.innerHTML = entries.map(([id, v]) => `
      <li><strong>${esc(personName(id))}</strong> ${esc(v > 0 ? t('getsBack') : t('owes'))} <strong>${esc(money(Math.abs(v)))}</strong></li>`).join('');
  }

  const plan = sb.settlePlan(balances);
  const planList = document.getElementById('plan-list');
  if (plan.length === 0) {
    planList.innerHTML = `<li class="muted">${esc(t('settledPlan'))}</li>`;
  } else {
    planList.innerHTML = plan.map((tr) => `
      <li><strong>${esc(personName(tr.fromId))}</strong> → <strong>${esc(personName(tr.toId))}</strong>: ${esc(money(tr.amountMinor))}</li>`).join('');
  }
}

function download(filename, text, mime) {
  const blob = new Blob([text], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportCSV() {
  const rows = [['title', 'amount', 'currency', 'paid_by', 'split_among']];
  for (const e of state.expenses) {
    rows.push([
      e.title,
      (e.amountMinor / 100).toFixed(2),
      state.currency,
      personName(e.payerId),
      e.participantIds.map(personName).join('; '),
    ]);
  }
  const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
  download('split-bill.csv', csv, 'text/csv');
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('add-person').addEventListener('click', () => {
    const input = document.getElementById('person-name');
    const name = input.value.trim();
    if (!name) return;
    state.people.push({ id: uid(), name });
    input.value = '';
    input.focus();
    saveState();
    render();
  });
  document.getElementById('person-name').addEventListener('keydown', (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      document.getElementById('add-person').click();
    }
  });

  document.getElementById('expense-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (state.people.length < 2) return alert(t('needPeople'));
    const title = document.getElementById('expense-title').value.trim() || 'Expense';
    const amount = parseFloat(document.getElementById('expense-amount').value);
    if (!amount || amount <= 0) return alert(t('needAmount'));
    const payerId = document.getElementById('payer').value;
    if (!payerId) return alert(t('needPayer'));
    const participantIds = [...document.querySelectorAll('#participants input:checked')].map((c) => c.value);
    if (participantIds.length === 0) return alert(t('needParticipants'));
    state.expenses.push({
      id: uid(),
      title,
      amountMinor: window.splitBill.toMinor(amount),
      payerId,
      participantIds,
    });
    document.getElementById('expense-title').value = '';
    document.getElementById('expense-amount').value = '';
    saveState();
    render();
  });

  document.getElementById('currency').addEventListener('change', (e) => {
    state.currency = e.target.value;
    saveState();
    render();
  });

  document.getElementById('lang-toggle').addEventListener('click', () => {
    state.lang = state.lang === 'en' ? 'ja' : 'en';
    saveState();
    render();
  });

  document.getElementById('export-json').addEventListener('click', () => {
    download('split-bill.json', JSON.stringify(state, null, 2), 'application/json');
  });
  document.getElementById('export-csv').addEventListener('click', exportCSV);
  document.getElementById('clear-all').addEventListener('click', () => {
    if (!confirm(t('confirmClear'))) return;
    state = defaultState();
    state.currency = document.getElementById('currency').value || DEFAULT_CURRENCY;
    saveState();
    render();
  });

  render();
});
