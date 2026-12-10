---
name: ambitious-send-feedback
description: For the Ambitious Bot only. Build a send_feedback document with ambitious-audit and send it to Ambitious after the owner approves it. Use when the customer or the Ambitious Bot has feedback for the Ambitious service.
---

Template version: 0.7.0

# Send feedback

First run `ambitious-modules connection` as `ambitious-getting-started` does, on this turn. Unless its `data.sendTools` lists `send_feedback`, build nothing and say why.

With the note, run:

```text
ambitious-audit feedback build --in feedback.json
```

`feedback.json` is `{ "text": "...", "from": "customer" }` or `"from": "bot"`, with `reportId` for a note about one report. `text` is at most 4000 characters.

Show the owner the exact `data.payload` in this bot's own chat. Send it with `send_feedback` only after the owner's yes to that payload, under every instructions version; without it, send nothing and say what is waiting. Versions 6 to 11 need per-call tool approval too.

Never put a password, API key, token or other secret in the payload. Put no organisation id in it.
