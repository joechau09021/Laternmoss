# Laternmoss

Ink Studio lives in this repo as a GitHub dependency. The 98 MB package is downloaded on a cloud machine when you run `npm install`. It is not stored in git, and it does not need to be downloaded to a laptop.

## On a cloud machine

Open this repository in a Cursor Cloud Agent or a GitHub Codespace. In the project folder:

```sh
npm install
npx ink-studio help
```

`npm install` reads `package.json` and fetches `@shapeshift-labs/ink-studio` from `github:siliconjungle/shapeshift-labs-ink-studio`. Node 18 or later is required.

Render the included scene:

```sh
npx ink-studio render model.js --colored
```

The picture is written to `studio/out/`.

## What stays on GitHub

GitHub keeps `package.json`, which is one line pointing at the Ink Studio repository. `node_modules` is gitignored.
