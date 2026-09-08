# Reform Panel

A business operations dashboard for managing customers, products, suppliers, services, scheduled work, and invoices.

The project combines a React interface with a Go backend built on PocketBase. It explores how daily operational work can live in one connected workspace.

## Main areas

- Customer records and related work.
- Product catalog, stock information, categories, and suppliers.
- Service planning and a calendar interface.
- Invoice views and PDF export.
- A custom backend hook for exchange-rate data.

## Stack

| Layer | Technologies |
| --- | --- |
| Interface | React 18 · React Router · Redux Toolkit · Bootstrap · SCSS |
| Data access | PocketBase JavaScript SDK |
| Backend | Go · PocketBase |
| Supporting UI | FullCalendar · TanStack Table · PDF tools |

## Repository layout

```text
FrontEnd/          React application
BackEnd/           Custom PocketBase backend
pb_schema.json    Collection schema export
docs/             Collection and relationship notes
```

## Local development

Use Node.js and npm for the frontend, and a Go toolchain compatible with the version declared in `BackEnd/go.mod` (Go 1.23.4).

Start the backend:

```sh
cd BackEnd
go run . serve --http=127.0.0.1:8090
```

Create your own local PocketBase admin account and inspect [`pb_schema.json`](pb_schema.json) before importing it into an empty development instance.

In a second terminal, start the frontend:

```sh
cd FrontEnd
npm ci
npm start
```

Review [`PocketBaseContext.js`](FrontEnd/src/PocketBaseContext.js) for the development API address and the `window._env_.REACT_APP_POCKETBASE_URL` runtime override. Configure your own backend before connecting the interface.

## Notes

- [`Product collections`](docs/product-collections.md) — original product, category, brand, and supplier notes.
- [`Customer and service relationships`](docs/customer-services.md) — original relationship design notes.
- [`Frontend development`](FrontEnd/README.md) — available frontend commands.

This repository is a development project. A fresh end-to-end setup and production deployment have not been validated as part of the documentation refresh. Use synthetic records for demonstrations and keep real customer data and credentials out of version control.
