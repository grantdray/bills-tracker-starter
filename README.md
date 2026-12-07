# Monthly bills tracker

A small, privacy-first starter for a monthly bill checklist. It runs in the browser, saves on the device, and ships with made-up example bills only.

![The monthly bills tracker showing example bills, the December total, and Internet and Electric due soon](docs/screenshot.png)

The screenshot was taken on December 7, 2026. "Due soon" follows the clock on your device, so a different day can highlight different bills.

## What you can do

- Add, edit, and delete bills
- For each bill: name, amount, due day of the month, category, autopay, and a paid-this-month checkbox
- See the monthly total, what is still unpaid, and which unpaid bills are due in the next 7 days
- Keep the list in this browser only (`localStorage`)

There is no account and no server.

## Example data

The first visit loads four fake bills: **Electric**, **Internet**, **Phone**, and **Streaming**. The amounts are placeholders. This project has no real names, banks, account numbers, card numbers, addresses, or emails. **Restore example bills** at the bottom of the page brings that sample list back.

## Run it locally

You need [Node.js](https://nodejs.org/) 20 or newer.

```bash
npm install
npm run dev
```

Vite prints a local address, usually http://localhost:5173. Open that in a browser.

Check the date math, then make a static build:

```bash
npm test
npm run build
```

`npm run build` writes the site into `dist/`. You can host that folder anywhere that serves static files. `npm run preview` serves the build on your machine.

## How this was built

I'm Grant Dray, a beginner in Ohio learning to code. I built this starter with Grok Build (Grok): we planned a tiny private bills list, wrote the page, and checked that the totals and due dates behave. It stays small on purpose so someone can read it in a few minutes.

- `src/App.jsx` is the screen: the summary, the form, and the list.
- `src/bills.js` is the math and the `localStorage` save/load.
- `src/bills.test.js` checks totals, due dates, and that the sample data stays fake.
- `src/styles.css` is the layout.

The stack is [Vite](https://vite.dev/) and [React](https://react.dev/). Months that do not have the chosen due day (the 31st in April, for example) count that bill on the last day of the month. Paid checkboxes clear when a new month starts.

## Privacy

Bills stay in your browser under the `localStorage` key `bills-tracker-starter.v1`. They are not sent anywhere. Clearing this site's data in the browser deletes them. There are no analytics and no `.env` secrets.

## License

MIT. See [LICENSE](LICENSE).
