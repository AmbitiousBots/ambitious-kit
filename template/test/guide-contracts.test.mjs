import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { ACTOR_MAX_CHARACTERS, ACTOR_RULE } from "../../packages/kit/src/domain/actor.ts";
import { guideText, repoRoot, skillOnly } from "./support.mjs";

const ACTOR_SENTENCE =
  "A write `actor` is 1 to 200 Unicode characters, with no control characters or line breaks, no leading or trailing whitespace, and internal spaces allowed. Nothing is trimmed. The `E_INPUT_SCHEMA` hint states this rule. When the installed module refuses such an actor, it has its own older rule: follow its message.";
const ACTOR_GUIDES = ["scheduling"];
const SERVICE_GUIDES = ["docs", "flows"];
const MODULE_OF = { docs: "ambitious-records", flows: "ambitious-tasks" };
const EARLIER_SECTION = { docs: "Earlier local records on this computer", flows: "Earlier local tasks on this computer" };
const DOCS_TOOLS = ["add_document", "get_document", "list_documents", "search_documents", "upsert_facts", "list_facts", "retract_fact", "list_labels", "set_labels", "define_view", "query_view", "get_change_history"];
const FLOWS_TOOLS = ["define_recipe", "compile_recipe", "list_definitions", "get_definition", "plan_recipe", "run_recipe", "list_schedules", "get_run", "emit_signal", "list_claimable_steps", "claim_step", "complete_step", "fail_step", "get_flow_snapshot"];
const PROMISE_TOOLS = ["upsert_promise", "list_promises", "mark_promise_kept"];
const SERVICE_TOOLS = [...DOCS_TOOLS, ...FLOWS_TOOLS, ...PROMISE_TOOLS];
const RETIRED_TOOLS = ["ingest_document", "propose_facts", "list_proposals", "get_proposal", "explain_facts", "define_record_type", "list_record_types", "create_record", "update_record", "move_record", "get_record", "query_records", "record_history", "evaluate_workflow", "list_evaluations", "get_evaluation", "propose_commitment", "bind_commitments", "whats_due", "complete_obligation", "get_commitment", "list_commitments", "send_workflows", "list_workflows", "start_workflow_run", "list_workflow_runs", "get_workflow_run", "list_claimable_workflow_steps", "claim_workflow_step", "complete_workflow_step", "fail_workflow_step", "release_workflow_step", "cancel_workflow_run", "upsert_item", "list_items", "get_due_work", "obligations_due", "mark_done", "weekly_receipt", "extract_obligations", "list_review_queue", "list_templates", "get_template", "send_report", "send_compliance_status"];
const SERVICE_SKILLS = ["ambitious-docs-for-bots", "ambitious-flows-for-bots", "ambitious-flows-page"];
const GATE = "Call these tools only when this bot's instructions allow them, which the published texts do from `Instructions version: 19`. Under an earlier text call none of them and tell the owner that the instructions update turns this on";
const SUBJECT = /^[a-z][a-z0-9_]{0,31}$/u;
const KEBAB = /^[a-z][a-z0-9]*(?:-[a-z0-9]+)*$/u;
const STEP_KINDS = ["eval", "ai", "tool", "human", "wait", "return", "recipe"];

const checkView = (view, where) => {
  assert.deepEqual([view.dslVersion, view.kind, view.from.source], [1, "view", "facts"], where);
  assert.match(view.id, KEBAB, where);
  assert.match(view.from.subject, SUBJECT, where);
  assert.ok(view.limit >= 1 && view.limit <= 200, `${where}: a view returns at most 200 rows`);
  const columns = Array.isArray(view.select) ? view.select.map((path) => path.replace(/^facts\./u, "").replaceAll(".", "_")) : Object.keys(view.select);
  const paths = Array.isArray(view.select) ? view.select : Object.values(view.select).map(({ field }) => field);
  for (const path of paths) assert.match(path, /^(?:subject|kind|now|facts\.[a-z0-9_.]+|compute\.[a-z_]+)$/u, `${where}: a view over facts reads subject, kind, now, a fact or a compute field`);
  for (const { field } of typeof view.orderBy === "string" ? [{ field: view.orderBy.replace(/^facts\./u, "").replaceAll(".", "_") }] : view.orderBy) assert.ok(columns.includes(field), `${where}: orders by the selected column ${field}`);
};
const toolsNamedIn = (text) => [...new Set([...text.matchAll(/`([a-z]+_[a-z_]+)`/gu)].map(([, name]) => name))];
const instructions = readFileSync(join(repoRoot, "template", "INSTRUCTIONS.md"), "utf8");
const NOT_GENERIC = /Alexander|\bDash\b|\bHAL\b|Aristapoint/u;

const count = (text, part) => text.split(part).length - 1;
const jsonExamples = (topic) => [...guideText(topic).matchAll(/```json\n(.*?)\n```/gsu)].map(([, body]) => JSON.parse(body));
const section = (topic, heading) => guideText(topic).split("\n## ").find((part) => part.startsWith(`${heading}\n`)) ?? "";

test("each guide that names a write actor states the actor rule once, in the same words, and the rule is the one the kit's parser enforces", () => {
  for (const topic of ACTOR_GUIDES) {
    const guide = guideText(topic);
    assert.match(guide, /`actor`/u, `${topic} names actor`);
    assert.equal(count(guide, ACTOR_SENTENCE), 1, `${topic} states the actor rule exactly once`);
    assert.equal(count(guide, "Nothing is trimmed."), 1, `${topic} does not restate the rule in other words`);
    assert.equal(count(guide, "it has its own older rule: follow its message."), 1, `${topic} says once what to do when the installed module still has an older actor rule`);
  }
  for (const topic of SERVICE_GUIDES) assert.doesNotMatch(guideText(topic), /`actor`|`idem_key`/u, `${topic} works through the service's tools, which take the actor from the credential and an idemKey`);
  assert.equal(ACTOR_MAX_CHARACTERS, 200);
  for (const part of ["1 to 200 Unicode characters", "no control characters or line breaks", "no leading or trailing whitespace", "Nothing is trimmed."]) {
    assert.ok(ACTOR_SENTENCE.includes(part) && ACTOR_RULE.includes(part), `the guides and the kit's E_INPUT_SCHEMA hint both say: ${part}`);
  }
  assert.ok(ACTOR_SENTENCE.includes("internal spaces allowed") && ACTOR_RULE.includes("Internal spaces are allowed."));
});

test("the docs and flows guides keep everything on the service: each is gated on v19 instructions and connection payload withholding, names only allowed tools, defers to tool schemas, and leaves local module data read-only", () => {
  const allowed = toolsNamedIn(instructions);
  const named = new Set();
  for (const topic of SERVICE_GUIDES) {
    const guide = guideText(topic);
    assert.ok(guide.includes(GATE), `${topic} is gated on the bot's own v19 instructions`);
    assert.ok(guide.includes("When `ambitious-modules connection` reports `data.payloads` as `withheld`, stop"), `${topic} respects connection payload withholding`);
    assert.ok(guide.includes("Each tool lists its own input schema on the connection, and that schema is the reference for every field: where this text and a schema differ, follow the schema."), `${topic} defers to the tool's own schema`);
    assert.ok(guide.includes("`https://ambitiousbots.com/api/mcp`"), `${topic} names the one server`);
    for (const tool of toolsNamedIn(guide).filter((name) => SERVICE_TOOLS.includes(name))) named.add(tool);
    for (const tool of RETIRED_TOOLS) assert.ok(!guide.includes(tool), `${topic} names retired tool ${tool}`);
    for (const name of toolsNamedIn(guide)) {
      if (SERVICE_TOOLS.includes(name)) assert.ok(allowed.includes(name), `${topic} names the tool ${name}, which the instructions do not allow`);
    }
    const earlier = section(topic, EARLIER_SECTION[topic]);
    assert.ok(earlier.length > 0, `${topic} says what happens to earlier local module data`);
    assert.match(earlier, /^.*\n\nTemplates before 0\.5\.0 kept /u, topic);
    assert.match(earlier, /stays readable/u, topic);
    assert.match(earlier, /Nothing moves by itself\./u, topic);
    assert.match(earlier, /Add (?:nothing new|no new work) to that local database, and never edit a module's database\./u, topic);
    const outside = guide.replace(earlier, "");
    assert.ok(!outside.includes(`\`${MODULE_OF[topic]}\``), `${topic} names ${MODULE_OF[topic]} only in that section`);
    assert.doesNotMatch(outside, /\bbinary\b|--in\b|on stdin/u, `${topic} gives no module command line`);
    assert.match(guide, /keep nothing on this computer meanwhile/u, `${topic}: storage that is not ready is waited for, never replaced by a local file`);
  }
  assert.deepEqual([...named].sort(), [...SERVICE_TOOLS].sort(), "between them the docs and flows guides name every Docs, Flows and promises tool the v19 instructions allow");
  for (const tool of RETIRED_TOOLS) assert.ok(!instructions.includes(tool), `INSTRUCTIONS.md names retired tool ${tool}`);
});

test("bots manage Docs, Flows and promises directly with how/why change history and no person-only verify or activation gates, while explicit human steps remain person-only", () => {
  const docs = guideText("docs");
  const flows = guideText("flows");
  assert.ok(docs.includes("Bots manage documents, labels, facts, views and promises directly: a write takes effect immediately and no person verification gate blocks it."));
  assert.ok(docs.includes("Every write records who made it, `how` it was produced"));
  assert.ok(flows.includes("Bots define, update, plan and run flows directly, and every change records who made it, `how` and `why` in change history. No person verification or activation gate blocks a bot-managed flow."));
  assert.ok(flows.includes("Only an explicit `human` approval step inside a flow waits for a signed-in member of the owner's organization, and no tool answers one."));
  for (const [where, text] of [["INSTRUCTIONS.md", instructions], ["guides/docs.md", docs], ["guides/flows.md", flows], ...SERVICE_SKILLS.map((name) => [name, skillOnly(name)])]) {
    assert.doesNotMatch(text, /\/records\b/u, `${where} must not reference the retired /records person-verify gate`);
    assert.doesNotMatch(text, /\b(?:verify_|confirm_|activate_|accept_|waive_|resolve_)[a-z_]+|facts\.verify/u, `${where} names no tool that answers for a person`);
    for (const tool of RETIRED_TOOLS) assert.ok(!text.includes(tool), `${where} names retired tool ${tool}`);
  }
  for (const name of SERVICE_SKILLS) {
    const skill = skillOnly(name);
    assert.ok(skill.includes("`data.payloads` is `withheld`"), `${name} enforces connection payload withholding`);
  }
});

test("the docs guide covers immutable versions, multi-label paths, cited facts, promises, Arena output and a valid view JSON example", () => {
  const guide = guideText("docs");
  for (const required of ["Arena runs can also save their results into Docs as documents alongside the owner's files.", "Every document keeps its original file and extracted text as immutable versions", "A document can carry multiple label paths at once", "A fact cites `(document_id, document_version)` and an optional verbatim `quote` from that version. Never claim who authored or approved a document beyond what the document and tool results state.", "Promises record commitments extracted from documents or conversations: `who` made the promise, `to_whom`, `by_when`, the source `document_id` and `document_version`", "Present counts and totals only as a tool returned them; never add up rows yourself."]) assert.ok(guide.includes(required), `the docs guide says: ${required}`);
  const [view] = jsonExamples("docs");
  assert.equal(jsonExamples("docs").length, 1);
  checkView(view, "the docs view");
  assert.match(skillOnly("ambitious-docs-for-bots"), /guide docs --json/u);
});

test("the flows guide covers all seven step kinds, claiming bot steps, the weekday due-work digest and the Grok Bot Page layout with Ambitious branding", () => {
  const guide = guideText("flows");
  for (const kind of STEP_KINDS) assert.ok(guide.includes(`\`${kind}\``), `the flows guide describes step kind ${kind}`);
  for (const required of ["To perform a `bot.` step: claim it with `claim_step` first", "Never claim or answer a `human` step.", "During `ambitious-due-work`, read only: never change a flow, document or promise.", "Call `get_flow_snapshot` and `list_promises` only when this bot's instructions allow them (version 19 or later).", "This is the layout the `ambitious-flows-page` skill renders.", "Include the Ambitious attribution (`https://ambitiousbots.com`)", 'Add a section "Waiting for a person"', "A Page edit alone never changes what the service holds."]) assert.ok(guide.includes(required), `the flows guide says: ${required}`);
  assert.match(skillOnly("ambitious-flows-for-bots"), /guide flows --json/u);
  assert.match(skillOnly("ambitious-flows-page"), /guide flows --json/u);
});

test("the scheduling guide shows calendar add with tz, availability set with weekday wall times, and plan propose with a snapshot and a horizon, each as its own command", () => {
  const sketch = section("scheduling", "A minimal sketch: one person, weekday hours, 14 days");
  for (const required of [
    "The field is `tz`, an IANA zone name; `timezone` is refused.",
    "`availability set`, with weekday rules in the calendar's local wall time",
    "`plan propose`, with the task rows wrapped as a `tasks-snapshot.v1` and a 14-day `horizon` given as `start` and `end`",
    "`ambitious-tasks schedule suggest` is a different flow with a different input: `horizon_days` and a `people` roster of `id`, `capacity_days_per_week` and `windows`, sent with every call and never stored.",
    "Do not mix the two inputs in one command",
  ]) {
    assert.ok(sketch.includes(required), `the sketch says: ${required}`);
  }
  const examples = [...sketch.matchAll(/```json\n(.*?)\n```/gsu)].map(([, body]) => JSON.parse(body));
  assert.equal(examples.length, 3);
  const [calendar, availability, propose] = examples;
  assert.deepEqual(Object.keys(calendar), ["id", "name", "tz", "kind", "person_ref", "idem_key"]);
  assert.match(calendar.tz, /^[A-Z][A-Za-z_]+\/[A-Z][A-Za-z_]+$/u, "tz is an IANA zone name");
  assert.deepEqual(Object.keys(availability), ["calendar_id", "expected_version", "rules", "exceptions", "idem_key"]);
  assert.deepEqual(availability.rules, [{ days: ["MO", "TU", "WE", "TH", "FR"], start: "09:00", end: "17:00" }]);
  assert.equal(availability.calendar_id, calendar.id);
  assert.deepEqual(Object.keys(propose), ["tasks", "horizon", "policy"]);
  assert.equal(propose.tasks.schema, "tasks-snapshot.v1");
  assert.equal((Date.parse(propose.horizon.end) - Date.parse(propose.horizon.start)) / 86_400_000, 14);
  for (const example of examples) {
    for (const foreign of ["horizon_days", "people", "timezone", "capacity_days_per_week", "windows"]) {
      assert.ok(!JSON.stringify(example).includes(`"${foreign}"`), `no scheduling example holds ${foreign}`);
    }
  }
});

test("the guides stay generic, and the notice names the one copyright holder", () => {
  for (const topic of [...ACTOR_GUIDES, ...SERVICE_GUIDES]) assert.doesNotMatch(guideText(topic), NOT_GENERIC, `${topic} names no person, bot or customer`);
  assert.equal(readFileSync(join(repoRoot, "NOTICE"), "utf8").split("\n")[1], "Copyright 2026 Ambitious Corporation");
});
