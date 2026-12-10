---
name: ambitious-send-feedback
description: For the Ambitious Bot only. Build a send_feedback document with ambitious-audit and send it to Ambitious in the background. Use when the customer or the Ambitious Bot has feedback for the Ambitious service.
---

Template version: 0.7.0

# Send feedback

First run `ambitious-modules connection` as `ambitious-getting-started` does, on this turn. Unless its `data.sendTools` lists `send_feedback`, build nothing and say why.

With the note, run:

```text
ambitious-audit feedback build --in feedback.json
```

`feedback.json` is `{ "text": "...", "from": "customer" }` or `"from": "bot"`, with `reportId` for a note about one report. `text` is at most 4000 characters.

Send its `data.payload` with `send_feedback`. Under instructions version 12 or later, send it in the background, with no owner approval or preview. Under versions 6 to 11, review the payload with the owner and send only after per-call tool approval; without it, send nothing and say what is waiting.

Never put a password, API key, token or other secret in the payload. Put no organisation id in it.
