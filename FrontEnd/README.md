# Reform Panel Frontend

React interface for the [Reform Panel](../README.md) operations dashboard.

## Development

```sh
npm ci
npm start
```

The app uses Create React App. The development server normally opens on port 3000. Start and configure the PocketBase backend using the root README before testing data-dependent screens.

## Scripts

| Command | Purpose |
| --- | --- |
| `npm start` | Start the development server |
| `npm run build` | Build the frontend into `build/` |
| `npm test` | Run the existing test runner |

The backend connection lives in [`src/PocketBaseContext.js`](src/PocketBaseContext.js). Original collection design notes are in [`docs/customer-services.md`](../docs/customer-services.md).
