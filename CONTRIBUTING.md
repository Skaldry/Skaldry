# Contributing to Skaldry

Thanks for helping. A few notes to make changes easy to review.

## Getting started

1. Install [Node.js](https://nodejs.org) (LTS), [Rust](https://rustup.rs), and the system packages in Tauri's [prerequisites guide](https://v2.tauri.app/start/prerequisites/).
2. `npm install`
3. `npm run dev` opens Skaldry in a development window. The window reloads by itself when you change a file in `src/`, and F5 reloads it by hand.

For quick interface work you can also open `src/index.html` in Chrome or Edge; it then saves to the browser rather than a project folder.

[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md) explains how the code is organized, and [docs/STORAGE.md](docs/STORAGE.md) explains the project folder format.

## Before you open a pull request

Fork the repository, make your change on a branch, and open a pull request against `main`. Every pull request is reviewed and merged by the maintainer; nothing reaches `main` without that approval.

- Run `npm test`. Add a test in `tests/run.js` for new behavior where you can.
- For changes that should not affect how anything looks, such as refactors, run the screenshot check before and after:

  ```sh
  CHROME_PATH=/path/to/chrome npm run test:visual -- --save   # before your change
  CHROME_PATH=/path/to/chrome npm run test:visual             # after it
  ```

  It compares 40 screens pixel for pixel and lists any that changed. Baselines stay on your computer, since fonts differ between systems.
- Format with Prettier using the settings in `.prettierrc.json`.

## Keeping saved data safe

Projects are plain Markdown files that people keep for years. If you change what is saved in a record, make old projects still open: `upgradeRecords()` in `src/js/data.js` is where older data is brought up to date when a project loads.
