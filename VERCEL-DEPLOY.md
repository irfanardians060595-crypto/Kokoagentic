# KOKO AGENTIC — Vercel deployment note

## TypeScript fix included

`components/HeroQuickAsk.tsx` now gives the assistant message and React state updater an explicit `ChatLine` type. The Vercel log previously shown referenced the old inline object literal at line 488. The fixed source in this package should instead contain:

```tsx
const assistantLine: ChatLine = {
  role: 'assistant',
  text: finalAnswer,
};
setThread((current: ChatLine[]): ChatLine[] =>
  [...current, assistantLine].slice(-8)
);
```

## Important when updating GitHub

1. Extract this ZIP and replace the repository's project files with the contents of the `KOKO-AGENTIC` folder.
2. Commit and push to the exact branch configured as the Vercel Production Branch.
3. In Vercel, open the deployment details and confirm the commit hash is the new commit you just pushed.
4. Redeploy that commit. Do not redeploy an older deployment or a branch that still contains the previous inline `setThread` callback.
5. Keep Vercel Root Directory set to the repository root (the folder containing this `package.json`).
6. Build Command should remain `npm run build`; its `prebuild` step runs `npm run koko:sync` before `next build`.

If the next Vercel log still shows the old code with `{ role: 'assistant', text: finalAnswer }` inline at `HeroQuickAsk.tsx`, Vercel is not building the updated commit/repository contents yet.

## Validation status

The ChatLine strict TypeScript regression, TSX transpilation, source/route assertions, SVG XML parsing, JavaScript syntax checks and ZIP integrity checks passed locally. A full Next.js production build was not run in this environment because `npm install` could not reach `registry.npmjs.org` (`EAI_AGAIN`).
