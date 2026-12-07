import { useEffect, useRef, useState } from "react";
import {
  DUE_SOON_DAYS,
  CATEGORIES,
  billToForm,
  blankForm,
  cloneExamples,
  duePhrase,
  dueSoonBills,
  formatMoney,
  isDueSoon,
  isExampleList,
  loadState,
  monthKey,
  monthLabel,
  monthlyTotal,
  parseBillForm,
  saveState,
  sortBills,
  unpaidTotal,
} from "./bills.js";

// One screen: a summary, bills due soon, and the full list.
// Each change is copied into localStorage. There is no account and no server.

const FIELD_ORDER = ["name", "amount", "dueDay", "category"];

function readInitialState() {
  try {
    return loadState(window.localStorage, new Date());
  } catch {
    return loadState(null, new Date());
  }
}

export default function App() {
  const today = new Date();
  const [state, setState] = useState(readInitialState);
  const [saveError, setSaveError] = useState("");
  const [mode, setMode] = useState(null);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(blankForm);
  const [errors, setErrors] = useState({});
  const [confirmingId, setConfirmingId] = useState(null);
  const [confirmRestore, setConfirmRestore] = useState(false);
  const dialogRef = useRef(null);

  useEffect(() => {
    try {
      saveState(state, window.localStorage);
      setSaveError("");
    } catch {
      setSaveError(
        "This browser blocked local save. Your list will last until you close the tab.",
      );
    }
  }, [state]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (!mode) {
      if (dialog.open) dialog.close();
      return;
    }
    if (!dialog.open) dialog.showModal();
    document.getElementById("bill-name")?.focus();
  }, [mode]);

  const ordered = sortBills(state.bills, today);
  const soon = dueSoonBills(state.bills, today);
  const usingExamples = isExampleList(state.bills);

  function openAdd() {
    setEditingId(null);
    setForm(blankForm());
    setErrors({});
    setMode("add");
  }

  function openEdit(bill) {
    setEditingId(bill.id);
    setForm(billToForm(bill));
    setErrors({});
    setConfirmingId(null);
    setMode("edit");
  }

  function closeForm() {
    setMode(null);
    setErrors({});
  }

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function submitForm(event) {
    event.preventDefault();
    const result = parseBillForm(form, editingId ?? crypto.randomUUID());
    if (!result.ok) {
      setErrors(result.errors);
      const first = FIELD_ORDER.find((field) => result.errors[field]);
      if (first) document.getElementById(`bill-${first}`)?.focus();
      return;
    }
    setState((current) => {
      const exists = current.bills.some((bill) => bill.id === result.bill.id);
      const bills = exists
        ? current.bills.map((bill) => (bill.id === result.bill.id ? result.bill : bill))
        : [...current.bills, result.bill];
      return { ...current, bills };
    });
    closeForm();
  }

  function togglePaid(id) {
    setState((current) => ({
      ...current,
      bills: current.bills.map((bill) =>
        bill.id === id ? { ...bill, paid: !bill.paid } : bill,
      ),
    }));
  }

  function deleteBill(id) {
    setState((current) => ({
      ...current,
      bills: current.bills.filter((bill) => bill.id !== id),
    }));
    setConfirmingId(null);
  }

  function restoreExamples() {
    setState({ month: monthKey(today), bills: cloneExamples() });
    setConfirmRestore(false);
    setConfirmingId(null);
  }

  return (
    <div className="page">
      <header>
        <p className="eyebrow">On this device only</p>
        <h1>Monthly bills</h1>
        <p className="lede">
          A private checklist for this month. Add what you owe, mark it paid, and
          see what is coming up. Nothing is uploaded.
        </p>
        <p className="month">{monthLabel(today)}</p>
        {usingExamples && (
          <p className="example-note">
            Showing example bills only: Electric, Internet, Phone, and Streaming.
            The amounts are made up.
          </p>
        )}
      </header>

      <main>
        {saveError && (
          <p className="banner" role="alert">
            {saveError}
          </p>
        )}

        <section className="stats" aria-label="Summary" aria-live="polite">
          <Stat label="Monthly total" value={formatMoney(monthlyTotal(state.bills))} />
          <Stat label="Still to pay" value={formatMoney(unpaidTotal(state.bills))} />
          <Stat
            label={`Due within ${DUE_SOON_DAYS} days`}
            value={String(soon.length)}
            highlight={soon.length > 0}
          />
        </section>

        <section className="panel" aria-labelledby="due-soon-heading">
          <div className="panel-head">
            <h2 id="due-soon-heading">Due soon</h2>
            <p className="section-help">
              Unpaid bills with a due date in the next {DUE_SOON_DAYS} days.
            </p>
          </div>
          {soon.length === 0 ? (
            <p className="empty-copy">Nothing unpaid is due in the next {DUE_SOON_DAYS} days.</p>
          ) : (
            <ul className="soon-list">
              {soon.map((bill) => (
                <li key={bill.id}>
                  <span className="soon-name">{bill.name}</span>
                  <span className="soon-when">{duePhrase(bill.dueDay, today)}</span>
                  <span className="soon-amount">{formatMoney(bill.amount)}</span>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="panel" aria-labelledby="all-bills-heading">
          <div className="list-head">
            <div>
              <h2 id="all-bills-heading">All bills</h2>
              <p className="section-help">Check a bill after you pay it this month.</p>
            </div>
            <button type="button" className="primary" onClick={openAdd}>
              Add a bill
            </button>
          </div>

          {ordered.length === 0 ? (
            <div className="empty">
              <p>No bills yet.</p>
              <button type="button" onClick={restoreExamples}>
                Restore example bills
              </button>
            </div>
          ) : (
            <ul className="bills">
              {ordered.map((bill) => (
                <BillCard
                  key={bill.id}
                  bill={bill}
                  today={today}
                  confirming={confirmingId === bill.id}
                  onTogglePaid={() => togglePaid(bill.id)}
                  onEdit={() => openEdit(bill)}
                  onAskDelete={() => setConfirmingId(bill.id)}
                  onCancelDelete={() => setConfirmingId(null)}
                  onDelete={() => deleteBill(bill.id)}
                />
              ))}
            </ul>
          )}
        </section>
      </main>

      <footer>
        <p>
          Saved in this browser only. Due dates follow the clock on this device.
          Paid checks clear when a new month starts.
        </p>
        {confirmRestore ? (
          <div className="restore-confirm">
            <p>Replace this list with the example bills?</p>
            <div className="actions">
              <button type="button" className="primary" onClick={restoreExamples}>
                Replace list
              </button>
              <button type="button" onClick={() => setConfirmRestore(false)}>
                Cancel
              </button>
            </div>
          </div>
        ) : (
          <button
            type="button"
            className="text-button"
            onClick={() =>
              state.bills.length === 0 ? restoreExamples() : setConfirmRestore(true)
            }
          >
            Restore example bills
          </button>
        )}
      </footer>

      <dialog
        ref={dialogRef}
        className="bill-dialog"
        aria-labelledby="bill-form-title"
        onClose={closeForm}
      >
        <form className="form" onSubmit={submitForm} autoComplete="off" noValidate>
          <h2 id="bill-form-title">{mode === "edit" ? "Edit bill" : "Add a bill"}</h2>

          <label>
            Name
            <input
              id="bill-name"
              value={form.name}
              onChange={(event) => updateField("name", event.target.value)}
              maxLength={40}
              aria-invalid={errors.name ? "true" : "false"}
              aria-describedby={errors.name ? "bill-name-error" : undefined}
            />
            {errors.name && (
              <span id="bill-name-error" className="field-error" role="alert">
                {errors.name}
              </span>
            )}
          </label>

          <div className="form-row">
            <label>
              Amount
              <input
                id="bill-amount"
                inputMode="decimal"
                value={form.amount}
                onChange={(event) => updateField("amount", event.target.value)}
                placeholder="70"
                aria-invalid={errors.amount ? "true" : "false"}
                aria-describedby={errors.amount ? "bill-amount-error" : "bill-amount-help"}
              />
              {errors.amount ? (
                <span id="bill-amount-error" className="field-error" role="alert">
                  {errors.amount}
                </span>
              ) : (
                <span id="bill-amount-help" className="help">
                  Dollars and cents, like 70 or 11.99.
                </span>
              )}
            </label>
            <label>
              Due day
              <input
                id="bill-dueDay"
                inputMode="numeric"
                value={form.dueDay}
                onChange={(event) => updateField("dueDay", event.target.value)}
                placeholder="12"
                aria-invalid={errors.dueDay ? "true" : "false"}
                aria-describedby={errors.dueDay ? "bill-due-error" : "bill-due-help"}
              />
              {errors.dueDay ? (
                <span id="bill-due-error" className="field-error" role="alert">
                  {errors.dueDay}
                </span>
              ) : (
                <span id="bill-due-help" className="help">
                  Day of the month, 1 to 31. Shorter months use the last day.
                </span>
              )}
            </label>
          </div>

          <label>
            Category
            <select
              id="bill-category"
              value={form.category}
              onChange={(event) => updateField("category", event.target.value)}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>

          <label className="check">
            <input
              type="checkbox"
              checked={form.autopay}
              onChange={(event) => updateField("autopay", event.target.checked)}
            />
            <span>Autopay</span>
          </label>
          <label className="check">
            <input
              type="checkbox"
              checked={form.paid}
              onChange={(event) => updateField("paid", event.target.checked)}
            />
            <span>Paid this month</span>
          </label>

          <div className="form-actions">
            <button type="submit" className="primary">
              {mode === "edit" ? "Save changes" : "Add bill"}
            </button>
            <button type="button" onClick={closeForm}>
              Cancel
            </button>
          </div>
        </form>
      </dialog>
    </div>
  );
}

function Stat({ label, value, highlight = false }) {
  return (
    <div className={highlight ? "stat stat-highlight" : "stat"}>
      <strong>{value}</strong>
      <span>{label}</span>
    </div>
  );
}

function BillCard({
  bill,
  today,
  confirming,
  onTogglePaid,
  onEdit,
  onAskDelete,
  onCancelDelete,
  onDelete,
}) {
  const soon = isDueSoon(bill, today);
  const className = ["bill", bill.paid ? "is-paid" : "", soon ? "is-soon" : ""]
    .filter(Boolean)
    .join(" ");

  return (
    <li className={className}>
      <label className="paid">
        <input type="checkbox" checked={bill.paid} onChange={onTogglePaid} />
        <span>Paid</span>
        <span className="sr-only"> this month: {bill.name}</span>
      </label>
      <div className="bill-main">
        <div className="bill-title">
          <h3>{bill.name}</h3>
          <p className="meta">
            {bill.category} · {bill.autopay ? "Autopay" : "Manual"}
          </p>
        </div>
        <p className="when">
          {duePhrase(bill.dueDay, today)}
          {soon && <span className="pill">Due soon</span>}
        </p>
        {confirming ? (
          <div className="actions" role="group" aria-label={`Delete ${bill.name}`}>
            <span className="confirm-copy">Delete {bill.name}?</span>
            <button type="button" className="danger" onClick={onDelete}>
              Delete
            </button>
            <button type="button" onClick={onCancelDelete}>
              Keep
            </button>
          </div>
        ) : (
          <div className="actions">
            <button type="button" onClick={onEdit}>
              Edit
            </button>
            <button type="button" className="danger" onClick={onAskDelete}>
              Delete
            </button>
          </div>
        )}
      </div>
      <p className="amount">{formatMoney(bill.amount)}</p>
    </li>
  );
}
