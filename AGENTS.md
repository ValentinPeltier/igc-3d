# Rules for the agents

Several agents work on this project at the same time, on the same computer. These rules keep them from
overwriting each other. What the owner asks in a conversation takes precedence.

## Git

- `develop` is the branch of the work, and the one to start from. It always builds and passes the tests.
- `production` is the branch that Cloudflare puts online. It only moves forward to a commit of `develop`, and
  only when the owner asks for it: never commit on it.
- Each time `production` moves forward, first propose to the owner the main changes to add, under the date of
  the day, to the changelog of the About page (`src/ui/aboutChangelog.ts`, texts in `src/i18n`).
- Never add texts to the release notes without the explicit agreement of the owner: show them the exact texts
  first. Once they agree, add them in a commit of `develop`.
- Commit messages: a gitmoji, an optional scope, a colon and a message in English, such as
  `✨(places): show the names of the summits`. The gitmoji replaces the type.
- Push only when the owner asks for it.
- Never commit secrets, nor the real flights of `flights.local/`, which hold personal data.

## Working in parallel

Each agent works on one subject, in its own worktree and on its own branch. Never edit the files of the main
folder or of the worktree of another agent.

```bash
# From the main folder
git worktree add .worktrees/<subject> -b <subject> develop
cd .worktrees/<subject> && npm ci
```

The main folder keeps port 5173, where the owner tests `develop`. Use another port in a worktree:
`npm run dev -- --port <port>`.

## Finishing a subject

Each agent merges its own work, as a single commit, then removes its branch and its worktree. One merge at a
time: if `develop` moves in the meantime, start again from step 1.

1. In the worktree, commit everything, then `git rebase develop`. When resolving conflicts, keep the work of the
   others.
2. Run `npm run build`, `npm test` and `npm run test:e2e`, and try the change in the browser.

   Run only one Playwright at a time on this computer, with the workers of its configuration. Before starting
   the browser tests or a Playwright script, check that no agent is running one (`pgrep -af playwright`), else
   wait.
3. In the main folder, check that `develop` is checked out and that `git status --short` shows nothing. Uncommitted
   changes there belong to someone else: never commit, stash or discard them. Wait, or ask their author.
4. Still in the main folder, check that `develop` has not moved, then merge:

   ```bash
   git merge-base --is-ancestor develop <subject> && git merge --ff --squash <subject> && git commit
   ```

5. Check that `git diff develop <subject>` shows nothing: all the work is in `develop`. If it shows something, delete
   nothing and find out why.
6. Stop the servers started from the worktree, move out of it, then clean up:

   ```bash
   git worktree remove .worktrees/<subject>
   git branch -D <subject>
   # Only if the branch exists on the remote
   git push origin --delete <subject>
   ```

   `-D` is needed because Git does not see a squashed branch as merged. If `git worktree remove` refuses, look at
   the files left there instead of forcing it. Only delete your own branch and worktree.

If `package-lock.json` changed, run `npm ci` in the main folder after the merge. This removes the cache of the development
server: restart it on port 5173.

## Code

- Everything is in English: code, comments, commits and documentation.
- The texts of the interface are the exception. They go through `t()` and live in `src/i18n/fr.ts` and
  `src/i18n/en.ts`: add each text to both files.
- In French texts, the spaces inside « and » are non-breaking spaces (U+00A0).
- Strict TypeScript without `any`, short functions, named exports, one line of JSDoc on each exported function.
  Comments explain why, not what.
- The values to tune go in `src/config.ts`.
- Do not add a library, nor a map or data service that needs a key or has a paid quota, without the agreement of
  the owner.
- Add only what was asked. Ideas go to `IDEAS.md`, and the choices worth explaining to `NOTES.md`.

## 3D models

- The files of `public/models` come from the scripts of `scripts/`: never edit them by hand. After changing a
  generator, build them again (`npm run generate:wings`, `generate:harnesses` or `generate:helmets`) and commit
  them. While working, build only the model you look at, as in `npm run generate:harnesses -- gin-verso-4`, and
  all of them before the commit.
- Never resolve a conflict on a `.gltf` file by hand: take either side, finish resolving the generators, then
  build the models again.

## Interface

- Follow `.agents/skills/frontend-design/SKILL.md` for any change to the interface.
- The interface on a computer is almost the same as on a phone: same buttons, icons and texts. Only the layout
  of the elements changes.
- The owner uses Firefox on an Android phone. Test there first, or in Firefox with a phone-sized window and touch
  events, then in Chromium and on a wide screen. CesiumJS does not handle gestures in the same way in each
  browser.
