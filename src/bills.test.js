import { describe, expect, it } from "vitest";
import {
  CATEGORIES,
  EXAMPLE_BILLS,
  STORAGE_KEY,
  billToForm,
  cloneExamples,
  daysUntilDue,
  duePhrase,
  dueSoonBills,
  formatMoney,
  isExampleList,
  loadState,
  monthKey,
  monthlyTotal,
  ordinal,
  parseBillForm,
  roundMoney,
  saveState,
  sortBills,
  unpaidTotal,
} from "./bills.js";

function memoryStorage(initial = {}) {
  const data = { ...initial };
  return {
    getItem(key) {
      return Object.prototype.hasOwnProperty.call(data, key) ? data[key] : null;
    },
    setItem(key, value) {
      data[key] = String(value);
    },
  };
}

const december7 = new Date(2026, 11, 7);

describe("example bills", () => {
  it("ships four made-up bills and no personal details", () => {
    expect(EXAMPLE_BILLS.map((bill) => bill.name)).toEqual([
      "Internet",
      "Electric",
      "Phone",
      "Streaming",
    ]);
    const blob = JSON.stringify(EXAMPLE_BILLS);
    expect(blob).not.toMatch(/@/);
    expect(blob).not.toMatch(/\d{9,}/);
    for (const bill of EXAMPLE_BILLS) {
      expect(CATEGORIES).toContain(bill.category);
      expect(bill.amount).toBeGreaterThan(0);
      expect(bill.dueDay).toBeGreaterThanOrEqual(1);
      expect(bill.dueDay).toBeLessThanOrEqual(31);
    }
  });

  it("totals the sample month, with Phone already paid", () => {
    expect(monthlyTotal(EXAMPLE_BILLS)).toBe(212.99);
    expect(unpaidTotal(EXAMPLE_BILLS)).toBe(167.99);
    expect(formatMoney(212.99)).toBe("$212.99");
    expect(formatMoney(11.99)).toBe("$11.99");
    expect(formatMoney(1000)).toBe("$1,000.00");
  });
});

describe("due dates", () => {
  it("lists unpaid bills due within 7 days on December 7", () => {
    expect(dueSoonBills(EXAMPLE_BILLS, december7).map((bill) => bill.name)).toEqual([
      "Internet",
      "Electric",
    ]);
    expect(duePhrase(9, december7)).toBe("Due Dec 9 · in 2 days");
    expect(duePhrase(12, december7)).toBe("Due Dec 12 · in 5 days");
  });

  it("skips a bill that is paid even when the date is close", () => {
    const today = new Date(2026, 11, 16);
    expect(daysUntilDue(18, today)).toBe(2);
    expect(dueSoonBills(EXAMPLE_BILLS, today)).toEqual([]);
  });

  it("rolls a past due day into next month", () => {
    expect(daysUntilDue(4, december7)).toBe(28);
    expect(duePhrase(4, december7)).toBe("Due Jan 4 · in 28 days");
    expect(daysUntilDue(7, december7)).toBe(0);
    expect(duePhrase(7, december7)).toBe("Due Dec 7 · today");
    expect(duePhrase(8, december7)).toBe("Due Dec 8 · tomorrow");
  });

  it("uses the last day when the month is shorter than the due day", () => {
    const feb26 = new Date(2026, 1, 26);
    expect(daysUntilDue(31, feb26)).toBe(2);
    expect(duePhrase(31, feb26)).toBe("Due Feb 28 · in 2 days");
  });

  it("counts whole days across the daylight saving change", () => {
    expect(daysUntilDue(9, new Date(2026, 2, 7))).toBe(2);
  });

  it("treats 7 days as soon and 8 days as later", () => {
    expect(daysUntilDue(14, december7)).toBe(7);
    expect(dueSoonBills([{ ...EXAMPLE_BILLS[1], dueDay: 14, paid: false }], december7)).toHaveLength(1);
    expect(dueSoonBills([{ ...EXAMPLE_BILLS[1], dueDay: 15, paid: false }], december7)).toHaveLength(0);
  });

  it("sorts unpaid bills first, then by how soon they are due", () => {
    expect(sortBills(EXAMPLE_BILLS, december7).map((bill) => bill.name)).toEqual([
      "Internet",
      "Electric",
      "Streaming",
      "Phone",
    ]);
  });

  it("formats ordinals", () => {
    expect(ordinal(1)).toBe("1st");
    expect(ordinal(2)).toBe("2nd");
    expect(ordinal(3)).toBe("3rd");
    expect(ordinal(11)).toBe("11th");
    expect(ordinal(12)).toBe("12th");
    expect(ordinal(13)).toBe("13th");
    expect(ordinal(21)).toBe("21st");
  });
});

describe("the bill form", () => {
  it("accepts a normal bill", () => {
    const result = parseBillForm(
      {
        name: "  Rent  ",
        amount: "900",
        dueDay: "1",
        category: "Housing",
        autopay: true,
        paid: false,
      },
      "rent-1",
    );
    expect(result.ok).toBe(true);
    expect(result.bill).toEqual({
      id: "rent-1",
      name: "Rent",
      amount: 900,
      dueDay: 1,
      category: "Housing",
      autopay: true,
      paid: false,
    });
  });

  it("rejects blank names, bad amounts, and impossible due days", () => {
    const result = parseBillForm(
      { name: "  ", amount: "0", dueDay: "32", category: "Nope", autopay: false, paid: false },
      "x",
    );
    expect(result.ok).toBe(false);
    expect(result.errors.name).toBeTruthy();
    expect(result.errors.amount).toBeTruthy();
    expect(result.errors.dueDay).toBeTruthy();
    expect(result.errors.category).toBeTruthy();
    expect(parseBillForm({ ...billToForm(EXAMPLE_BILLS[0]), amount: "11.999" }, "x").ok).toBe(false);
  });
});

describe("browser storage", () => {
  it("starts from the examples when storage is empty or broken", () => {
    expect(loadState(memoryStorage(), december7).bills.map((bill) => bill.name)).toEqual(
      EXAMPLE_BILLS.map((bill) => bill.name),
    );
    const broken = memoryStorage({ [STORAGE_KEY]: "{not json" });
    expect(loadState(broken, december7).bills).toHaveLength(4);
    expect(isExampleList(loadState(null, december7).bills)).toBe(true);
  });

  it("keeps an empty list and drops a bill that is not usable", () => {
    const empty = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({ month: "2026-12", bills: [] }),
    });
    expect(loadState(empty, december7).bills).toEqual([]);

    const mixed = memoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        month: "2026-12",
        bills: [{ name: "" }, EXAMPLE_BILLS[0]],
      }),
    });
    expect(loadState(mixed, december7).bills.map((bill) => bill.name)).toEqual(["Internet"]);
  });

  it("saves and loads the same list", () => {
    const storage = memoryStorage();
    const state = { month: "2026-12", bills: cloneExamples() };
    saveState(state, storage);
    const loaded = loadState(storage, december7);
    expect(loaded.month).toBe("2026-12");
    expect(loaded.bills).toEqual(state.bills);
    expect(monthKey(december7)).toBe("2026-12");
  });

  it("clears paid checks when the month changes", () => {
    const storage = memoryStorage();
    saveState({ month: "2026-12", bills: cloneExamples() }, storage);
    const january = new Date(2027, 0, 3);
    const loaded = loadState(storage, january);
    expect(loaded.month).toBe("2027-01");
    expect(loaded.bills.every((bill) => bill.paid === false)).toBe(true);
    expect(loaded.bills.map((bill) => bill.name)).toEqual(
      EXAMPLE_BILLS.map((bill) => bill.name),
    );
  });

  it("still treats the sample list as examples after a paid check changes", () => {
    const edited = cloneExamples().map((bill) =>
      bill.id === "example-electric" ? { ...bill, paid: true } : bill,
    );
    expect(isExampleList(edited)).toBe(true);
    edited[0].amount = 1;
    expect(isExampleList(edited)).toBe(false);
  });
});

describe("money rounding", () => {
  it("keeps cents", () => {
    expect(roundMoney(11.99)).toBe(11.99);
    expect(roundMoney("86")).toBe(86);
  });
});
