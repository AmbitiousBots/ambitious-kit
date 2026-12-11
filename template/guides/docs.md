# Keep documents, facts, views and promises in Ambitious Docs

This is reference text for the `ambitious-docs-for-bots` skill, printed by the installer's `guide` command. The stored skill has the hard rules; where the two differ, follow the stricter one.

Ambitious Docs holds the owner's documents, immutable versions, multi-label paths, facts tied to a document version, views, change history and promises in the owner's organization on the Ambitious service (`https://ambitiousbots.com/api/mcp`). Arena runs can also save their results into Docs as documents alongside the owner's files.
Call these tools only when this bot's instructions allow them, which the published texts do from `Instructions version: 19`. Under an earlier text call none of them and tell the owner that the instructions update turns this on; the `auto-update` guide says how that update is applied.
Before any call, check the Ambitious connection as the `connection` guide says. When `ambitious-modules connection` reports `data.payloads` as `withheld`, stop and call none of these tools until the platform's own connector details confirm `https://ambitiousbots.com/api/mcp`.
Each tool lists its own input schema on the connection, and that schema is the reference for every field: where this text and a schema differ, follow the schema.

## Tools

| When | Tool | Input |
| --- | --- | --- |
| Store or read a document and its immutable versions | `add_document`, `get_document` | Title, content or original plus extracted text, labels, `how` and `why`; or document id and optional version |
| List or search documents | `list_documents`, `search_documents` | Optional query text, label filter, `limit` and pagination cursor |
| Write, read or retract typed facts cited to a document version | `upsert_facts`, `list_facts`, `retract_fact` | `idemKey`, `subject`, `facts` (`key`, `value`, `(document_id, document_version)`, optional `quote`, `type`), or `subject`/`kind`/`limit`/`after`, plus `how` and `why` |
| List or update multi-label paths on a document | `list_labels`, `set_labels` | Optional prefix and `limit`; or document id, label paths, `how` and `why` |
| Define or read a declared view over facts | `define_view`, `query_view` | `view` (`dslVersion` 1, `kind` `view`, `id`, `version`, `select`, optional `title`, `from`, `where`, `compute`, `groupBy`, `orderBy`, `limit`); or `viewId` |
| Inspect who changed a document, fact, label, flow or promise, how and why | `get_change_history` | Target reference, optional `limit` and pagination cursor |
| Record, list or mark promises kept with proof | `upsert_promise`, `list_promises`, `mark_promise_kept` | `idemKey`, `who`, `to_whom`, `by_when`, `document_id`, `document_version`, optional `quote`, filters, or promise id plus proof reference, `how` and `why` |

## Documents, versions, labels and change history

Every document keeps its original file and extracted text as immutable versions: updating a document adds a new version and keeps every earlier version readable. A document can carry multiple label paths at once, such as `vendors/example` and `renewals/2026`, so the same document appears wherever it belongs without making a second copy; use `list_labels` to reuse existing paths and `set_labels` to update labels without altering the body.
Bots manage documents, labels, facts, views and promises directly: a write takes effect immediately and no person verification gate blocks it. Every write records who made it, `how` it was produced (such as the tool, document or bot run) and `why` it changed; keep `how` and `why` short and factual, and use `get_change_history` when the owner asks what changed and why.
A fact cites `(document_id, document_version)` and an optional verbatim `quote` from that version. Never claim who authored or approved a document beyond what the document and tool results state. Update a superseded fact with `upsert_facts` or remove it from active reads with `retract_fact`; the old value stays in change history.

## Subjects, keys, types, views and promises

A subject is a kind, a colon and an id, such as `account:42`; agree the kind and keys with the owner before the first write. Keys use lower-case dotted segments, and types are `text`, `int`, `number`, `bool`, `date` (`"YYYY-MM-DD"`), `datetime` or `json`. A view is an immutable declared list over facts (bump `version` to change it):

```json
{"dslVersion":1,"kind":"view","id":"open-accounts","version":1,"from":{"source":"facts","subject":"account"},"where":{"eq":[{"$":"facts.stage"},"open"]},"select":["subject","facts.owner","facts.due_on"],"orderBy":"facts.due_on","limit":100}
```

`query_view` returns `rows`, `count`, `refreshedAt` and `nowUsed`; say when `limit` may have cut a list off. Present counts and totals only as a tool returned them; never add up rows yourself.
Promises record commitments extracted from documents or conversations: `who` made the promise, `to_whom`, `by_when`, the source `document_id` and `document_version`, and an optional `quote`. Use `list_promises` to inspect open promises and `mark_promise_kept` with proof once fulfilled; never invent a due date or mark one kept without evidence.

## Keys, limits and errors

Every write with `idemKey` must reuse one stable key and exact input on retry; on `E_CONFLICT`, read current state before retrying and never repeat a timed-out write under a new key first. Relay every error verbatim: `E_INVALID_PAYLOAD` (schema mismatch), `E_NOT_FOUND` (missing document, view or promise), `E_ORG_NOT_READY` (organization storage not ready; try again later and keep nothing on this computer meanwhile), `E_UNAUTHENTICATED` or `E_FORBIDDEN` (sign-in or organization access missing; follow the `connect` guide of the `ambitious-getting-started` skill).

## Earlier local records on this computer

Templates before 0.5.0 kept typed records in the `ambitious-records` module's database on this computer. That data stays readable with that module's `type list`, `query` and `history` commands. Nothing moves by itself. When the owner wants a record carried over, read it with the module, agree its shape with the owner and store it in Ambitious Docs through the tools above. Add nothing new to that local database, and never edit a module's database. Never place a password, API key, token or other secret in any document, fact, label or promise.
