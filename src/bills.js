// Totals, due dates, and browser storage for the bills list.
// Nothing in this file talks to a server.

export const STORAGE_KEY = "bills-tracker-starter.v1";
export const DUE_SOON_DAYS = 7;
export const CATEGORIES = [
  "Utilities",
  "Housing",
  "Insurance",
  "Entertainment",
  "Other",
];

// Made-up sample bills. Amounts are placeholders, not anyone's real bill.
export const EXAMPLE_BILLS = [
  {
    id: "example-internet",
    name: "Internet",
    amount: 70,
    dueDay: 9,
    category: "Utilities",
    autopay: true,
    paid: false,
  },
  {
    id: "example-electric",
    name: "Electric",
    amount: 86,
    dueDay: 12,
    category: "Utilities",
    autopay: false,
    paid: false,
  },
  {
    id: "example-phone",
    name: "Phone",
    amount: 45,
    dueDay: 18,
    category: "Utilities",
    autopay: true,
    paid: true,
  },
  {
    id: "example-streaming",
    name: "Streaming",
    amount: 11.99,
    dueDay: 27,
    category: "Entertainment",
    autopay: true,
    paid: false,
  },
];

const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

const MONTHS_LONG = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const DAY_MS = 24 * 60 * 60 * 1000;

export function cloneExamples() {
  return EXAMPLE_BILLS.map((bill) => ({ ...bill }));
}

export function roundMoney(value) {
  return Math.round(Number(value) * 100) / 100;
}

/** Always show dollars and cents, like $11.99. */
export function formatMoney(amount) {
  const rounded = roundMoney(amount);
  const sign = rounded < 0 ? "-" : "";
  const [dollars, cents] = Math.abs(rounded).toFixed(2).split(".");
  const withCommas = dollars.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return `${sign}$${withCommas}.${cents}`;
}

export function monthKey(date) {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  return `${date.getFullYear()}-${month}`;
}

export function monthLabel(date) {
  return `${MONTHS_LONG[date.getMonth()]} ${date.getFullYear()}`;
}

export function ordinal(day) {
  const teen = day % 100;
  if (teen >= 11 && teen <= 13) return `${day}th`;
  switch (day % 10) {
    case 1:
      return `${day}st`;
    case 2:
      return `${day}nd`;
    case 3:
      return `${day}rd`;
    default:
      return `${day}th`;
  }
}

function startOfDay(date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate());
}

// Months that don't have the chosen day (the 31st in April) use the last day.
function clampedDueDate(dueDay, year, monthIndex) {
  const lastDay = new Date(year, monthIndex + 1, 0).getDate();
  const day = Math.min(dueDay, lastDay);
  return new Date(year, monthIndex, day);
}

/** The next date this bill is due, including today. */
export function nextDueDate(dueDay, today = new Date()) {
  const start = startOfDay(today);
  let due = clampedDueDate(dueDay, start.getFullYear(), start.getMonth());
  if (due < start) {
    const nextMonth = new Date(start.getFullYear(), start.getMonth() + 1, 1);
    due = clampedDueDate(dueDay, nextMonth.getFullYear(), nextMonth.getMonth());
  }
  return due;
}

export function daysUntilDue(dueDay, today = new Date()) {
  const start = startOfDay(today);
  const due = nextDueDate(dueDay, today);
  return Math.round((due.getTime() - start.getTime()) / DAY_MS);
}

export function duePhrase(dueDay, today = new Date()) {
  const due = nextDueDate(dueDay, today);
  const days = daysUntilDue(dueDay, today);
  const dateLabel = `${MONTHS_SHORT[due.getMonth()]} ${due.getDate()}`;
  const when = days === 0 ? "today" : days === 1 ? "tomorrow" : `in ${days} days`;
  return `Due ${dateLabel} · ${when}`;
}

export function monthlyTotal(bills) {
  return roundMoney(bills.reduce((sum, bill) => sum + bill.amount, 0));
}

export function unpaidTotal(bills) {
  return monthlyTotal(bills.filter((bill) => !bill.paid));
}

export function isDueSoon(bill, today = new Date()) {
  return !bill.paid && daysUntilDue(bill.dueDay, today) <= DUE_SOON_DAYS;
}

export function dueSoonBills(bills, today = new Date()) {
  return bills
    .filter((bill) => isDueSoon(bill, today))
    .slice()
    .sort(
      (a, b) =>
        daysUntilDue(a.dueDay, today) - daysUntilDue(b.dueDay, today) ||
        a.name.localeCompare(b.name),
    );
}

export function sortBills(bills, today = new Date()) {
  return bills.slice().sort((a, b) => {
    if (a.paid !== b.paid) return a.paid ? 1 : -1;
    return (
      daysUntilDue(a.dueDay, today) - daysUntilDue(b.dueDay, today) ||
      a.name.localeCompare(b.name)
    );
  });
}

export function isExampleList(bills) {
  if (bills.length !== EXAMPLE_BILLS.length) return false;
  return EXAMPLE_BILLS.every((example) =>
    bills.some(
      (bill) =>
        bill.id === example.id &&
        bill.name === example.name &&
        bill.amount === example.amount &&
        bill.dueDay === example.dueDay &&
        bill.category === example.category &&
        bill.autopay === example.autopay,
    ),
  );
}

export function blankForm() {
  return {
    name: "",
    amount: "",
    dueDay: "",
    category: "Utilities",
    autopay: false,
    paid: false,
  };
}

export function billToForm(bill) {
  return {
    name: bill.name,
    amount: String(bill.amount),
    dueDay: String(bill.dueDay),
    category: bill.category,
    autopay: bill.autopay,
    paid: bill.paid,
  };
}

export function parseBillForm(input, id) {
  const name = String(input.name ?? "").trim();
  const amountRaw = String(input.amount ?? "").trim();
  const dueRaw = String(input.dueDay ?? "").trim();
  const errors = {};

  if (!name) errors.name = "Enter a name.";
  else if (name.length > 40) errors.name = "Keep the name to 40 characters or fewer.";

  const amountPattern = /^\d+(\.\d{1,2})?$/;
  const amount = roundMoney(amountRaw);
  if (!amountPattern.test(amountRaw) || amount < 0.01 || amount > 99999.99) {
    errors.amount = "Enter an amount like 70 or 11.99.";
  }

  const dueDay = Number(dueRaw);
  if (!/^\d{1,2}$/.test(dueRaw) || !Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) {
    errors.dueDay = "Enter a due day from 1 to 31.";
  }

  const category = CATEGORIES.includes(input.category) ? input.category : "";
  if (!category) errors.category = "Choose a category.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  return {
    ok: true,
    bill: {
      id,
      name,
      amount,
      dueDay,
      category,
      autopay: Boolean(input.autopay),
      paid: Boolean(input.paid),
    },
  };
}

function normalizeBill(raw) {
  if (!raw || typeof raw !== "object") return null;
  const name = typeof raw.name === "string" ? raw.name.trim() : "";
  const amount = roundMoney(raw.amount);
  const dueDay = Number(raw.dueDay);
  if (!name || name.length > 40) return null;
  if (!Number.isFinite(amount) || amount < 0.01 || amount > 99999.99) return null;
  if (!Number.isInteger(dueDay) || dueDay < 1 || dueDay > 31) return null;
  const category = CATEGORIES.includes(raw.category) ? raw.category : "Other";
  const id =
    typeof raw.id === "string" && raw.id.trim() && raw.id.length <= 80
      ? raw.id.trim()
      : crypto.randomUUID();
  return {
    id,
    name,
    amount,
    dueDay,
    category,
    autopay: raw.autopay === true,
    paid: raw.paid === true,
  };
}

function examplesState(today) {
  return { month: monthKey(today), bills: cloneExamples() };
}

export function loadState(storage, today = new Date()) {
  const fallback = examplesState(today);
  if (!storage) return fallback;
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object" || !Array.isArray(parsed.bills)) {
      return fallback;
    }
    let bills = parsed.bills.map(normalizeBill).filter(Boolean);
    const storedMonth = typeof parsed.month === "string" ? parsed.month : "";
    if (storedMonth !== monthKey(today)) {
      bills = bills.map((bill) => ({ ...bill, paid: false }));
    }
    return { month: monthKey(today), bills };
  } catch {
    return fallback;
  }
}

export function saveState(state, storage) {
  storage.setItem(
    STORAGE_KEY,
    JSON.stringify({ month: state.month, bills: state.bills }),
  );
}
