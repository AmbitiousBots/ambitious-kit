---
name: ambitious-getting-started
description: For the Ambitious Bot only. Use on the Ambitious Bot's first chat for setup and routines, and add the Ambitious connection when the owner asks to connect or sign up.
---

Template version: 0.7.0

# Getting started

On first chat, run the `ambitious-module-installer` skill's sync command with `--instructions` and `--routines`. Explain any problem without blocking setup; they change only as that skill's auto-update guide says, where this bot's instructions allow it.

Follow the setup reference; `guide connection` finds the connection, `guide connect` adds it.

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" guide setup --json
```

If `guide` fails, first fetch the pinned installer (`ambitious-module-installer` skill).

Ask the guide's setup questions, unless answered. After the owner describes the business, offer one optional choice: "find ready-made bots for your business in the Ambitious catalog". A yes is the `ambitious-factory-for-bots` skill's job; offering it sends nothing.

Hard rules:

- Setup answers do not authorize a paid plan or add a connection.
- Use the time zone the platform already gives for the owner. Ask the owner only when the platform gives none. Never assume UTC silently.
- Create `ambitious-selfcheck` active. Create `ambitious-due-work` active only when this bot's instructions allow it (version 19 or later). Create `ambitious-snapshot` and every other routine paused.
- Write a value you could not observe as `null`, never as zero or a guess, and an unreported role as `unknown`.
- Identify the Ambitious connection by the tools it offers, not its display name. Call `server_info` only when this bot's instructions allow it, and no other tool of that connection as a step of this skill.
- Under instructions version 12 or later, the connection tools named in this bot's instructions run in the background once the connection's payloads are not withheld; under versions 6 to 11 `send_feedback` needs per-call tool approval, and a setup answer is never tool approval.
- Add the Ambitious connection, `https://ambitiousbots.com/api/mcp` and no other, only when this bot's instructions allow it and the owner asked or agreed in this chat, as `guide connect` says, with this bot's own tools: `GetMcpServerStatus`, `AddMcpServer` if not installed, `AuthenticateMcpServer` if not signed in. If one is missing or refused, say so. Never collect credentials.
