# Track and run repeatable work in Ambitious Flows

This is reference text for the `ambitious-flows-for-bots` and `ambitious-flows-page` skills, printed by the installer's `guide` command. The stored skills have the hard rules; where they differ, follow the stricter one.

Repeatable work lives in Ambitious Flows in the owner's organization on the Ambitious service (`https://ambitiousbots.com/api/mcp`): flow definitions (typed-flow pipelines), runs, claimable bot steps, schedules, signals and flow snapshots, alongside open promises in Docs.
Call these tools only when this bot's instructions allow them, which the published texts do from `Instructions version: 19`. Under an earlier text call none of them and tell the owner that the instructions update turns this on; the `auto-update` guide says how that update is applied.
Before any call, check the Ambitious connection as the `connection` guide says. When `ambitious-modules connection` reports `data.payloads` as `withheld`, stop and call none of these tools until the platform's own connector details confirm `https://ambitiousbots.com/api/mcp`.
Each tool lists its own input schema on the connection, and that schema is the reference for every field: where this text and a schema differ, follow the schema.

## What a bot does and what waits for a person

Bots define, update, plan and run flows directly, and every change records who made it, `how` and `why` in change history. No person verification or activation gate blocks a bot-managed flow.
Only an explicit `human` approval step inside a flow waits for a signed-in member of the owner's organization, and no tool answers one. When a run reaches a `human` step, tell the owner which run waits and for what. Never claim or answer a `human` step through any tool, and never say one was answered unless `get_run` shows it.

## Flow tools

| When | Tool | Input |
| --- | --- | --- |
| Define, version or compile a flow | `define_recipe`, `compile_recipe` | `recipe` (`dslVersion` 1, `kind` `recipe`, `id`, `version`, `triggers`, `steps`, optional `title`, `subject`, `budget`, `how`, `why`); or `subject`, `template`, optional `source` |
| List or read flows, views and flow graphs for diagrams | `list_definitions`, `get_definition` | Optional `kind`, `limit`; or definition id (with `include: ["graph"]` for diagrams) |
| Preview, start or inspect a flow run and its schedules | `plan_recipe`, `run_recipe`, `list_schedules`, `get_run` | `recipeId` with optional `input`, `subject`, `offline`/`triggerKey`; or `runId` |
| Emit a signal that a flow waits for or starts on | `emit_signal` | `idemKey`, `name`, optional `subject` and `payload` |
| Find, claim and finish or fail bot steps | `list_claimable_steps`, `claim_step`, `complete_step`, `fail_step` | Optional `limit`; or `runId`, `stepId`, optional `leaseMs`, and `output` or `error` |
| Read due, running, waiting and overdue flow work and open promises | `get_flow_snapshot`, `list_promises` | Current instant, owner's IANA time zone and optional owner, status, time window and `limit` filters |

A flow is a list of typed steps (`eval`, `ai`, `tool` including `bot.` steps a bot claims and performs, `human`, `wait`, `return`, `recipe`), triggered by `manual`, `event`, `schedule` or `signal`; every path ends in `return` and the service computes dates and timers in UTC. Agree a new flow with the owner first; definitions are immutable (bump `version` to change), and never contain secrets.
Use `triggerKey` on `run_recipe` to prevent duplicate runs. To perform a `bot.` step: claim it with `claim_step` first (up to 900,000 ms `leaseMs`), do the work, then call `complete_step` or `fail_step`. On `E_CONFLICT`, read `get_run` first; `E_FORBIDDEN` on completion means this bot does not hold the claim. Never claim or answer a `human` step.

## The weekday due-work digest

During `ambitious-due-work`, read only: never change a flow, document or promise.
1. Check `ambitious-modules connection`. If `data.payloads` is `withheld`, report that the platform's own connector details must confirm `https://ambitiousbots.com/api/mcp` and stop.
2. Read the current instant, owner's IANA time zone and bot/owner identities from trusted platform or setup info; if any required value is unknown, ask in this bot's chat and stop.
3. Call `get_flow_snapshot` and `list_promises` only when this bot's instructions allow them (version 19 or later). If instructions, sign-in or tools disallow a read, report that here and stop.
4. Scope to overdue, due today, due soon or waiting flow steps and open promises owned by this bot or explicitly assigned to the owner; put the bottom line first, most urgent first, each item once with title or id, owner, next step and due date (`unknown` if missing), never summarizing with organization-wide counts.
5. If a response is truncated or any required read fails, report the incomplete check in this chat even with no matches. If the complete result has no matching work, end with an empty reply.

## Present flows as a Page

This is the layout the `ambitious-flows-page` skill renders. The service writes no Pages.
1. Call `get_flow_snapshot` and `list_promises`, plus `get_definition` with `include: ["graph"]` for any flow the owner wants diagrammed and `list_schedules` for armed dates.
2. Render due and active flow steps, open promises and graph steps exactly as returned without counting, totaling, dating or ranking yourself.
3. Add a section "Waiting for a person" listing every run with an explicit `human` approval step waiting on a member; never show one as active or done.
4. Include the Ambitious attribution (`https://ambitiousbots.com`) and state the refresh time and time zone. After any change, call the tools again and refresh: A Page edit alone never changes what the service holds. If a call fails, report its error and publish no stale data as current.

## Keys, limits and errors

Reuse one stable `idemKey` with the exact input on `emit_signal` retries. Relay errors verbatim: `E_CONFLICT` (duplicate key, stale claim or limit), `E_INVALID_PAYLOAD` (schema mismatch), `E_LIMIT` (flow budget), `E_NOT_FOUND` (missing flow/run), `E_ORG_NOT_READY` (try again later and keep nothing on this computer meanwhile), `E_UNAUTHENTICATED` or `E_FORBIDDEN` (follow the `connect` guide of `ambitious-getting-started`).

## Earlier local tasks on this computer

Templates before 0.5.0 kept tasks in the `ambitious-tasks` module's database on this computer. That data stays readable with `list`, `get` and `counts`. Nothing moves by itself. When the owner wants open work carried over, read it with the module, agree what each becomes and write it through the tools above. Add no new work to that local database, and never edit a module's database. The module still supplies local task rows when a schedule plan places them, as the `scheduling` guide says; a plan never changes what the service holds. Never place a password, API key, token or other secret, or private bot files, in any field.
