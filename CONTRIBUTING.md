# Contributing

Thank you for your interest in IGC 3D. Issues and pull requests are welcome, in English or in French.

## Report a problem or suggest an idea

Open an [issue](https://github.com/ValentinPeltier/igc-3d/issues). For a problem, say what you did, what you
expected and what happened, with your browser and your device. A screenshot helps.

**An IGC file holds personal data**: the name of the pilot, and where they were and when. Issues are public, so
think about it before you attach a real one. Often, a few lines of the file are enough, without the name.

## Set up the project

Fork the repository, then with Node.js 22.17 or later:

```bash
npm install
npm run dev
```

The demo flight is enough for most changes. To open the site from a phone on the same network, use
`npm run dev -- --host`.

## Before a pull request

For a large change, open an issue first, to agree on it before you spend time on it. Then:

1. Run `npm run build`, which also checks the types, `npm test`, and `npm run test:e2e` for the tests in a browser.
   These need `npx playwright install firefox chromium --only-shell` once.
2. Try the change in a browser: first in Firefox on a phone, or in a phone-sized window with touch events, then
   in Chromium and on a wide screen.
3. Check that no real flight and no secret is in your commits.

## Conventions

- Code, comments, commits and documentation are in English.
- A commit message starts with a [gitmoji](https://gitmoji.dev), then an optional scope and a colon, such as
  `✨(places): show the names of the summits`.
- Each text of the interface goes in both `src/i18n/fr.ts` and `src/i18n/en.ts`.
- The values to tune go in `src/config.ts`.
- Discuss a new library first, and any service that needs a key or has a paid quota.

[AGENTS.md](AGENTS.md) has the other conventions, in its parts "Code" and "Interface". Its rules on worktrees,
on merging into `develop` and on ports are for the agents of the owner: they do not apply to you. Work on a
branch of your fork, started from `develop`, and open a pull request to `develop`.

## License

Your contributions are under the [MIT license](LICENSE), like the rest of the project.
