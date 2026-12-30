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

## Add a wing or a harness

The 3D models are not drawn in a 3D editor: scripts build them from shapes written in code. A new model is
therefore code, and the files that the script writes in `public/models/`, which you commit but never edit by
hand. Start from the existing model that looks the most like yours.

Common rules:

- Follow the photos and the published figures of the maker, without the logos. Do not copy photos, renders or 3D
  files into the project.
- The `id` is the name in lower case with dashes, such as `gin-verso-4`. It names the files, and stays in the
  settings of the users: do not rename it later.
- The colorways are those that the maker sells. The first one is the one of the files. A color that you guess
  from a photo is fine: say so in the pull request.
- Each part that a colorway paints is a material, whose name starts with `wing` or `harness`. Each colorway gives
  a `#rrggbb` color to every one of them, and to nothing else.

### A wing

1. In `scripts/paraglider/wings/specs.mjs`, add the flat span, the projected span and the largest chord in
   metres, and the number of cells, for a middle size. Add `lines`, the line length, if the maker publishes it.
2. In `scripts/paraglider/wings/designs.mjs`, trace the pattern: the zones of the top and of the underside, the
   color of the rest, the winglets if any (`fin`), and the rows of lines (`THREE_ROWS`, `TWO_ROWS` or
   `PARAKITE_ROWS`). The comment at the top of the file explains the coordinates. Wings that share a pattern
   share the same object.
3. In `src/gear/wings.ts`, add the wing with its name, its class (`A` to `D`, or `parakite`), its risers
   (`2-line`, `3-line` or `parakite`) and its colorways. The risers are drawn from this kind.
4. Run `npm run generate:wings`.

### A harness

1. Write its shape as a function in `scripts/paraglider/harnesses/`: `pods.mjs` for a pod, `seated.mjs` for a
   seated harness, `strings.mjs` for a string harness. Add it to the list that the file exports. It gives the
   `id`, the `shell`, its `material`, the `regions` of other colors, the sewn `details`, and `hasLegs`: `false`
   for a pod, which hides the legs. `common.mjs` has the helpers.
2. In `src/gear/harnesses.ts`, add the harness with the same `id`, its `kind` (`pod` or `seated`), its name and
   its colorways. For a harness flown without accelerator, add `hasSpeedBar: false`.
3. Run `npm run generate:harnesses`.

### Check it

- `npm test` checks the colors of the files and the number of triangles, near and far away.
- With `npm run dev`, choose the model in the "Gear" tab of the settings, turn around it in the preview, and look
  at it on a flight, from close, from far away and from the eyes of the pilot.
- Update the number of models in [README.md](README.md), and note in [NOTES.md](NOTES.md) what you had to guess.
- Put a screenshot next to the photo of the maker in the pull request, without committing them.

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
