import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readJson, repoRoot, sha256, skillOnly, templateRoot } from "./support.mjs";

const KIT_VERSION = "0.7.0";
const PREVIOUS_KIT_VERSION = "0.6.3";
const INSTRUCTIONS_VERSION = 18;
const INSTRUCTIONS_FIRST_TEMPLATE = PREVIOUS_KIT_VERSION;
const INSTRUCTIONS_SHA256 = "d77b302ef1ee6695a01987eb2c40ff90fac1c779f5c1e140fb50f66c924a2388";
const PREVIOUS_INSTRUCTIONS_SHA256 = "a8d4a525c36307e83a7d8e669e1fab31408ea5efa5a480d91aa85ab16fe95040";
const NEW_GRANTS = ["item-read-tools", "item-write-tool"];
const WITHDRAWN_GRANTS = [];
const PROMPT_FIRST_TEMPLATES = { "ambitious-selfcheck": KIT_VERSION, "ambitious-snapshot": "0.4.5", "ambitious-due-work": PREVIOUS_KIT_VERSION };
const PINS_SHA256 = "8291fe6e57927db8a893fc92458b980cee09018ea07552c135d26537108441f3";

const text = (...path) => readFileSync(join(repoRoot, ...path), "utf8");
const bot = readJson(join(templateRoot, "bot.json"));

test(`the kit, its packages, the example module and the lockfile are all version ${KIT_VERSION}`, () => {
  const versions = ["package.json", "packages/kit/package.json", "packages/lint/package.json", "packages/depcruise/package.json", "examples/hello/package.json"].map((file) => [
    file,
    readJson(join(repoRoot, file)).version,
  ]);
  assert.deepEqual(
    versions,
    versions.map(([file]) => [file, KIT_VERSION]),
  );
  assert.equal(readJson(join(repoRoot, "examples", "hello", "package.json")).devDependencies["@ambitious/kit"], KIT_VERSION);
  const locked = readJson(join(repoRoot, "package-lock.json")).packages;
  assert.deepEqual(
    ["", "examples/hello", "packages/kit", "packages/lint", "packages/depcruise"].map((path) => locked[path].version),
    Array(5).fill(KIT_VERSION),
  );
  assert.match(text("examples", "hello", "test", "cli.test.ts"), new RegExp(`"version":"${KIT_VERSION.replaceAll(".", "\\.")}"`, "u"));
});

test(`bot.json, every skill and the installer pin carry template version ${KIT_VERSION}`, () => {
  assert.equal(bot.version, KIT_VERSION);
  const skills = readdirSync(join(templateRoot, "skills"), { withFileTypes: true }).filter((entry) => entry.isDirectory());
  assert.ok(skills.length >= 15);
  for (const { name } of skills) {
    assert.match(skillOnly(name), new RegExp(`^Template version: ${KIT_VERSION.replaceAll(".", "\\.")}$`, "mu"), `${name} carries the template version line`);
  }
  assert.ok(bot.skills.every(({ body }) => body.startsWith(`Template version: ${KIT_VERSION}\n`)));
  const installerSkill = skillOnly("ambitious-module-installer");
  assert.ok(installerSkill.includes(`releases/download/kit-v${KIT_VERSION}/ambitious-modules-${KIT_VERSION}.mjs`));
  assert.equal(installerSkill.includes(PREVIOUS_KIT_VERSION), false, "the installer skill pins this release, not the one before");
});

test(`the instructions stay version ${INSTRUCTIONS_VERSION}, byte for byte the text template ${INSTRUCTIONS_FIRST_TEMPLATE} published, in the file and in bot.json, and version ${INSTRUCTIONS_VERSION - 1} is kept byte for byte, and the difference in what is allowed is the item read and write grants`, () => {
  const instructions = text("template", "INSTRUCTIONS.md");
  assert.ok(instructions.startsWith(`Instructions version: ${INSTRUCTIONS_VERSION}\n`));
  assert.equal(sha256(instructions), INSTRUCTIONS_SHA256);
  assert.equal(bot.instructions, instructions, "bot.json embeds the same instructions text");
  assert.ok(bot.instructions.startsWith(`Instructions version: ${INSTRUCTIONS_VERSION}\n`));
  const { versions } = readJson(join(templateRoot, "instructions.json"));
  const current = versions.at(-1);
  assert.deepEqual(
    [current.version, current.firstTemplate, current.file, current.sha256],
    [INSTRUCTIONS_VERSION, INSTRUCTIONS_FIRST_TEMPLATE, "INSTRUCTIONS.md", INSTRUCTIONS_SHA256],
    "no instructions version was published by this release",
  );
  assert.equal(versions.length, INSTRUCTIONS_VERSION);
  const previous = versions.at(-2);
  assert.deepEqual([previous.version, previous.file, previous.sha256, sha256(text("template", previous.file))], [INSTRUCTIONS_VERSION - 1, `instructions/${INSTRUCTIONS_VERSION - 1}.md`, PREVIOUS_INSTRUCTIONS_SHA256, PREVIOUS_INSTRUCTIONS_SHA256], "the archive preserves the text from template 0.6.2");
  assert.deepEqual([current.grants.filter((grant) => !previous.grants.includes(grant)), previous.grants.filter((grant) => !current.grants.includes(grant))], [NEW_GRANTS, WITHDRAWN_GRANTS], "version 18 adds the item read and write grants");
  assert.deepEqual(Object.keys(current.reasons).filter((grant) => !previous.grants.includes(grant)), NEW_GRANTS, "each new grant carries its reason");
});

test("the snapshot and due-work prompts are the ones template 0.6.3 had, the selfcheck prompt is new with this template and the one before it is recorded as earlier, and the module pins are the ones template 0.4.10 had", () => {
  assert.equal(sha256(text("template", "modules.lock.json")), PINS_SHA256, "template/modules.lock.json pins the module releases template 0.4.10 pinned");
  const versions = Object.fromEntries(readJson(join(templateRoot, "modules.lock.json")).map((row) => [row.module, row.version]));
  assert.deepEqual(
    { tasks: versions.tasks, records: versions.records, compliance: versions.compliance, contracts: versions.contracts, audit: versions.audit, video: versions.video, scheduling: versions.scheduling, constraints: versions.constraints },
    { tasks: "0.1.4", records: "0.1.2", compliance: "0.1.2", contracts: "0.1.1", audit: "0.4.1", video: "0.1.1", scheduling: "0.1.1", constraints: "0.1.1" },
  );
  const history = readJson(join(templateRoot, "routines.json"));
  for (const [name, { current }] of Object.entries(history)) {
    assert.equal(current.firstTemplate, PROMPT_FIRST_TEMPLATES[name], `${name} keeps the prompt an recorded template first provides`);
  }
  assert.deepEqual([history["ambitious-selfcheck"].earlier[0].firstTemplate, history["ambitious-selfcheck"].earlier[0].whitespaceSha256], ["0.4.6", "f1b74f91df36f142084771624ec9f11e98b0ffb831b5f6d834051c51b2412639"], "the selfcheck prompt templates 0.4.6 to 0.6.3 published is recorded as earlier, so a bot that still runs it is told it is out of date");
});

test(`the README and the package guides name the ${KIT_VERSION} release files and carry its release notes`, () => {
  const readme = text("README.md");
  for (const name of ["kit", "lint", "depcruise"]) assert.ok(readme.includes(`file:vendor/ambitious-${name}-${KIT_VERSION}.tgz`), name);
  const { devDependencies } = readJson(join(repoRoot, "package.json"));
  const templateGuide = text("repo-template", "CONTRIBUTING.md");
  for (const name of ["@ambitious/typescript7", "typescript"]) {
    assert.ok(templateGuide.includes(`\`${name}\` to \`${devDependencies[name]}\``), `the template guide pins ${name}`);
  }
  assert.ok(readme.includes(`\`kit-v${KIT_VERSION}\``));
  const notes = readme.split(`\n### ${KIT_VERSION}\n`)[1]?.split("\n### ")[0] ?? "";
  for (const required of ["`server_info` and `check_updates`", "`server_info`, `send_report` and `send_feedback`", "is still found", "`data.monitoring`", "must answer exactly `ambitiousbots.com/mcp/v1`", "no longer offer a paid review", "The instructions stay version 18", "`data.address`, `data.checkUpdates` and `data.sendTools`", "until the bots it serves run this installer or a later one", "The selfcheck routine's prompt changes with the withheld rule above, and the earlier prompt is recorded in `routines.json`", "the other two prompts and the module pins stay the same.", "keeps its old text until that file is replaced by hand"]) assert.ok(notes.includes(required), required);
  const lastNotes = readme.split(`\n### ${PREVIOUS_KIT_VERSION}\n`)[1]?.split("\n### ")[0] ?? "";
  for (const required of ["Instructions version 18 adds", ...NEW_GRANTS.map((grant) => `\`${grant}\``), "template/instructions/17.md", "Bots on versions 13 to 17", "7:30 AM", "empty reply", "missing digest"]) assert.ok(lastNotes.includes(required), `the ${PREVIOUS_KIT_VERSION} release notes say: ${required}`);
  const previousNotes = readme.split("\n### 0.6.2\n")[1].split("\n### ")[0];
  for (const required of ["Instructions version 17 adds one grant", "`get-definition-tool`", "read-only `get_definition`", "The published version 16 text is in `template/instructions/16.md`", "Bots on versions 13 to 16 apply version 17 on their daily selfcheck", "routine prompts and module pins from 0.6.1", "tasks 0.1.4", "records 0.1.2", "contracts 0.1.1", "compliance 0.1.2", "audit 0.4.1", "video 0.1.1", "scheduling 0.1.1", "constraints 0.1.1", "An upgrade preserves the data in each module's database."]) {
    assert.ok(previousNotes.includes(required), `the 0.6.2 release notes say: ${required}`);
  }
  assert.ok(readme.indexOf(`### ${KIT_VERSION}`) < readme.indexOf(`### ${PREVIOUS_KIT_VERSION}`) && readme.indexOf(`### ${PREVIOUS_KIT_VERSION}`) < readme.indexOf("### 0.6.2"), "the newest release notes come first, and the earlier ones stay as history");
  assert.ok(previousNotes.includes("For a recipe, the bot can request its graph for a diagram in Pages."), "the release notes scope the diagram graph to a recipe");
  assert.ok(readme.includes("Under versions 13 to 17 the daily selfcheck applies version 18 itself"), "older copies with self-apply gain the item tools through the verified update");
  assert.ok(readme.includes("That text keeps the fact and recipe tools and the read-only `get_definition` tool that version 17 adds"), "the note names the service tools those bots gain");
  assert.ok(readme.includes("Version 18 (template 0.6.3) adds item reads and writes and the weekday digest."), "the instructions list names version 18 as the present text");
  assert.equal(readme.includes("can call `get_definition` on the same daily selfcheck"), false, "the selfcheck applies version 18; it does not call get_definition");
  assert.equal(readme.includes("nodes and edges"), false, "the diagram wording names a recipe's graph");
  assert.ok(text("packages", "kit", "README.md").includes(`ambitious-modules-${KIT_VERSION}.mjs`));
  assert.ok(text("packages", "kit-python", "README.md").includes(`ambitious_kit-${KIT_VERSION}.pyz`));
  assert.ok(text("MODULE_CONTRACT.md").includes(`ambitious-install-${KIT_VERSION}.mjs`));
  assert.ok(text("examples", "hello", "README.md").includes(`"version":"${KIT_VERSION}"`));
});
