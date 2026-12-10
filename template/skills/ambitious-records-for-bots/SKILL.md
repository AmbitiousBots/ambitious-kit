---
name: ambitious-records-for-bots
description: For the Ambitious Bot only. Use when the Ambitious Bot keeps records or runs its due-work digest.
---

Template version: 0.7.0

# Records and due work

For subject facts and views, use `upsert_facts`, `list_facts`, `define_view` and `query_view`, only when this bot's instructions allow them (version 15 or later); otherwise call none and tell the owner.

Use `upsert_item` for records and `list_items` or `get_due_work` for reads only when this bot's instructions allow them (version 18 or later). Follow the guide for the read-only weekday digest.

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" guide records --json
```

If the digest cannot read the guide, report the failed check and stop before fetching anything.
For interactive work: If `guide` fails, first fetch the pinned installer (`ambitious-module-installer` skill).

Hard rules:

- Agree the kind and its keys with the owner before the first write.
- A fact is usable once written. Only a signed-in member of the owner's organization marks one verified, on the service's `/records` page; no tool does. Never say one is unless a tool result shows it.
- The service holds the record. Keep no copy in a module's database on this computer.
- Present counts and totals only as a tool returned them, and say when `limit` may have cut a list off.
- Never place credentials in a fact.
