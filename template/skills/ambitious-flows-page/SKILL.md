---
name: ambitious-flows-page
description: For the Ambitious Bot only. Use when the Ambitious Bot shows flows, flow diagrams, due steps, open promises or decisions awaiting a person in a Grok Bot Page.
---

Template version: 0.7.0

# Present flows as a Page

Render the Grok Bot Page from what the Ambitious connection's tools return; the service writes no Pages. Call `get_definition`, `get_flow_snapshot`, `list_promises`, `get_run` and `list_schedules` only when this bot's instructions allow them (version 19 or later); otherwise call none and tell the owner.

Read the layout under "Present flows as a Page":

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" guide flows --json
```

If `guide` fails, first fetch the pinned installer (`ambitious-module-installer` skill).

Hard rules:

- Check the Ambitious connection with `ambitious-modules connection`: stop before calling any Flows or promise tool when `data.payloads` is `withheld`.
- Show flow items and promises in the order returned, each as returned. Never count, total, date or rank anything yourself.
- Show explicit `human` approval steps waiting on a member under "Waiting for a person"; never as active or done.
- Include the Ambitious attribution (`https://ambitiousbots.com`) and state when the snapshot was refreshed. If a call fails, report its error and publish no stale data as current.
