# Agent preset preview clips

One `<presetId>.wav` per ready-made agent stack, played by the dashboard's
**Ready-made voice** card. The FE derives the URL from the preset id
(`/agent-previews/<id>.wav`); a missing file shows "Preview unavailable".

The clips are rendered offline with the worker's own LiveKit Inference TTS, so the
voice ids never leave the backend and nothing is synthesised at page-view time.
Re-render whenever a preset's voice changes:

```bash
cd portvilla-BE && pnpm build && pnpm presets:export > /tmp/presets.json
```

```bash
cd portvilla-agent && uv run python scripts/render_preset_previews.py /tmp/presets.json ../portvilla-LE/portvilla-LE/public/agent-previews
```

Needs `LIVEKIT_URL`, `LIVEKIT_API_KEY`, `LIVEKIT_API_SECRET` in `portvilla-agent/.env.local`
and outbound network access. Decision: `portvilla-BE/docs/decisions/2026-09-13-agent-stack-presets.md`.
