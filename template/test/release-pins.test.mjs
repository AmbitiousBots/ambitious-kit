import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { readJson, repoRoot, sha256, skillOnly, templateRoot } from "./support.mjs";

const KIT_VERSION = "0.7.0";
const INSTRUCTIONS_VERSION = 19;
const INSTRUCTIONS_FIRST_TEMPLATE = "0.7.0";
const INSTRUCTIONS_SHA256 = "fe18da05286ebf3e2abd4d2fcae8cb81c5f19385a79cf1ff4fd6e9db1d5258b0";
const PREVIOUS_INSTRUCTIONS_SHA256 = "d77b302ef1ee6695a01987eb2c40ff90fac1c779f5c1e140fb50f66c924a2388";
const NEW_GRANTS = ["background-service-tools", "docs-tools", "flows-tools", "promise-tools"];
const WITHDRAWN_GRANTS = ["report-tool", "active-snapshot", "background-tools", "compliance-status-tool", "fact-tools", "recipe-tools", "get-definition-tool", "item-read-tools", "item-write-tool"];
const PROMPT_FIRST_TEMPLATES = { "ambitious-selfcheck": KIT_VERSION, "ambitious-snapshot": KIT_VERSION, "ambitious-due-work": KIT_VERSION };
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
  assert.equal(skills.length, 12);
  for (const { name } of skills) {
    assert.match(skillOnly(name), new RegExp(`^Template version: ${KIT_VERSION.replaceAll(".", "\\.")}$`, "mu"), `${name} carries the template version line`);
  }
  assert.ok(bot.skills.every(({ body }) => body.startsWith(`Template version: ${KIT_VERSION}\n`)));
  const installerSkill = skillOnly("ambitious-module-installer");
  assert.ok(installerSkill.includes(`releases/download/kit-v${KIT_VERSION}/ambitious-modules-${KIT_VERSION}.mjs`));
  assert.doesNotMatch(installerSkill, /ambitious-modules-0\.6\.3\.mjs/u, "the installer skill pins this release, not the one before");
});

test(`the instructions are version ${INSTRUCTIONS_VERSION}, first published by this release, in the file and in bot.json, and version ${INSTRUCTIONS_VERSION - 1} is kept byte for byte, with the v19 Docs, Flows and promises grants`, () => {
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
    "this release publishes one instructions version",
  );
  assert.equal(versions.length, INSTRUCTIONS_VERSION);
  const previous = versions.at(-2);
  assert.deepEqual([previous.version, previous.file, previous.sha256, sha256(text("template", previous.file))], [INSTRUCTIONS_VERSION - 1, `instructions/${INSTRUCTIONS_VERSION - 1}.md`, PREVIOUS_INSTRUCTIONS_SHA256, PREVIOUS_INSTRUCTIONS_SHA256], "the archive preserves the text from template 0.6.3");
  assert.deepEqual([current.grants.filter((grant) => !previous.grants.includes(grant)), previous.grants.filter((grant) => !current.grants.includes(grant))], [NEW_GRANTS, WITHDRAWN_GRANTS], "version 19 adds the Docs, Flows, promises and background-service grants and withdraws the retired grants");
  assert.deepEqual(Object.keys(current.reasons).filter((grant) => !previous.grants.includes(grant)), NEW_GRANTS, "each new grant carries its reason");
});

test("the routine prompt history records the updated 0.7.0 prompts and the module pins are the ones template 0.4.10 had", () => {
  assert.equal(sha256(text("template", "modules.lock.json")), PINS_SHA256, "template/modules.lock.json pins the module releases template 0.4.10 pinned");
  const versions = Object.fromEntries(readJson(join(templateRoot, "modules.lock.json")).map((row) => [row.module, row.version]));
  assert.deepEqual(
    { tasks: versions.tasks, records: versions.records, compliance: versions.compliance, contracts: versions.contracts, audit: versions.audit, video: versions.video, scheduling: versions.scheduling, constraints: versions.constraints },
    { tasks: "0.1.4", records: "0.1.2", compliance: "0.1.2", contracts: "0.1.1", audit: "0.4.1", video: "0.1.1", scheduling: "0.1.1", constraints: "0.1.1" },
  );
  const history = readJson(join(templateRoot, "routines.json"));
  for (const [name, { current }] of Object.entries(history)) {
    assert.equal(current.firstTemplate, PROMPT_FIRST_TEMPLATES[name], `${name} records the template version that published its current prompt`);
  }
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
  for (const required of ["Instructions version 19", ...NEW_GRANTS.map((grant) => `\`${grant}\``), "template/instructions/18.md", "Bots on versions 13 to 18", "ambitious-docs-for-bots", "ambitious-flows-for-bots", "ambitious-flows-page", "get_flow_snapshot", "list_promises", "kit 0.6.3", "apply-template.mjs"]) assert.ok(notes.includes(required), required);
  const v063Notes = readme.split("\n### 0.6.3\n")[1].split("\n### ")[0];
  for (const required of ["Instructions version 18 adds", "`item-read-tools`", "`item-write-tool`", "template/instructions/17.md", "7:30 AM"]) {
    assert.ok(v063Notes.includes(required), `the 0.6.3 release notes stay preserved: ${required}`);
  }
  const v062Notes = readme.split("\n### 0.6.2\n")[1].split("\n### ")[0];
  for (const required of ["Instructions version 17 adds one grant", "`get-definition-tool`", "read-only `get_definition`", "The published version 16 text is in `template/instructions/16.md`"]) {
    assert.ok(v062Notes.includes(required), `the 0.6.2 release notes stay preserved: ${required}`);
  }
  assert.ok(readme.indexOf(`### ${KIT_VERSION}`) < readme.indexOf("### 0.6.3"), "the newest release notes come first, and the earlier ones stay as history");
  assert.ok(readme.includes("Under versions 13 to 18 the daily selfcheck applies version 19 itself"), "older copies with self-apply gain the v19 tools through the verified update");
  assert.ok(readme.includes("Version 19 (template 0.7.0) moves the template to Ambitious Docs, Flows, Arena and promises"), "the instructions list names version 19 as the present text");
  assert.ok(text("packages", "kit", "README.md").includes(`ambitious-modules-${KIT_VERSION}.mjs`));
  assert.ok(text("packages", "kit-python", "README.md").includes(`ambitious_kit-${KIT_VERSION}.pyz`));
  assert.ok(text("MODULE_CONTRACT.md").includes(`ambitious-install-${KIT_VERSION}.mjs`));
  assert.ok(text("examples", "hello", "README.md").includes(`"version":"${KIT_VERSION}"`));
});
