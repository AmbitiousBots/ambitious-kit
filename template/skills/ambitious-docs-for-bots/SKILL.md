---
name: ambitious-docs-for-bots
description: For the Ambitious Bot only. Use when the Ambitious Bot keeps documents, labels, facts, views, change history or promises in Ambitious Docs.
---

Template version: 0.7.0

# Ambitious Docs and promises

Ambitious Docs holds the owner's documents, immutable versions, multi-label paths, facts tied to a document version, views, change history and promises in the owner's organization on the service.

Use `add_document`, `get_document`, `list_documents`, `search_documents`, `upsert_facts`, `list_facts`, `retract_fact`, `list_labels`, `set_labels`, `define_view`, `query_view`, `get_change_history`, `upsert_promise`, `list_promises` and `mark_promise_kept` only when this bot's instructions allow them (version 19 or later); otherwise call none and tell the owner.

Read how to store documents, facts, views and promises:

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" guide docs --json
```

If `guide` fails, first fetch the pinned installer (`ambitious-module-installer` skill).

Hard rules:

- Check the Ambitious connection with `ambitious-modules connection`: stop before calling any Docs or promise tool when `data.payloads` is `withheld`.
- Bots manage documents, labels, facts, views and promises directly; no person verification is needed for a write to take effect. Record `how` and `why` on changes so change history stays clear.
- Keep original files and extracted text as immutable versions, organize with multi-label paths, and tie each fact to its `(document_id, document_version)` and optional `quote` without claiming authorship.
- Record every promise with who made it, to whom, by when, the source document and version, and the proof when marked kept.
- The service holds the documents and promises. Keep no copy in a module's database on this computer.
- Present counts and totals only as a tool returned them, and say when `limit` may have cut a list off.
- Never place a password, API key, token or other secret in any document, fact or promise.
