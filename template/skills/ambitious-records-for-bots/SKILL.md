---
name: ambitious-records-for-bots
description: For the Ambitious Bot only. Use when the Ambitious Bot keeps records or runs its due-work digest.
---

Template version: 0.6.3

# Records and due work

A record is a subject and the facts about it, in the owner's organization on the service. Use the Ambitious connection's tools, such as `upsert_facts`, `list_facts`, `define_view` and `query_view`, only when this bot's instructions allow them (version 15 or later); otherwise call none and tell the owner.

Use `upsert_item` for records and `list_items` or `get_due_work` for reads only when this bot's instructions allow them (version 18 or later). For the weekday digest, follow the records guide to select matching rows. Never write during the digest.

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" guide records --json
```

If `guide` fails, first fetch the pinned installer (`ambitious-module-installer` skill).

Hard rules:

- Agree the kind and its keys with the owner before the first write.
- A fact is usable once written. Only a signed-in member of the owner's organization marks one verified, on the service's `/records` page; no tool does. Never say one is unless a tool result shows it.
- The service holds the record. Keep no copy in a module's database on this computer.
- Present counts and totals only as a tool returned them, and say when `limit` may have cut a list off.
- Never place credentials in a fact.
