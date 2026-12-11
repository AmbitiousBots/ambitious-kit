---
name: ambitious-flows-for-bots
description: For the Ambitious Bot only. Use when the Ambitious Bot defines or runs repeatable flows, claims bot steps, checks flow snapshots or runs the weekday due-work digest.
---

Template version: 0.7.0

# Ambitious Flows and due work

Repeatable work lives in Ambitious Flows in the owner's organization on the service: flow definitions, runs, steps, schedules, signals and flow snapshots, alongside open promises.

Use `define_recipe`, `compile_recipe`, `list_definitions`, `get_definition`, `plan_recipe`, `run_recipe`, `list_schedules`, `get_run`, `emit_signal`, `list_claimable_steps`, `claim_step`, `complete_step`, `fail_step`, `get_flow_snapshot` and `list_promises` only when this bot's instructions allow them (version 19 or later); otherwise call none and tell the owner. Follow the guide for the read-only weekday digest.

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" guide flows --json
```

If the digest cannot read the guide, report the failed check and stop before fetching anything.
For interactive work: If `guide` fails, first fetch the pinned installer (`ambitious-module-installer` skill).

Hard rules:

- Check the Ambitious connection with `ambitious-modules connection`: stop before calling any Flows or promise tool when `data.payloads` is `withheld`.
- Bots define, update and run flows directly with change history (`how` and `why`); no person activation gate is needed for a bot-managed flow to take effect.
- Explicit `human` approval steps inside a flow still wait for a signed-in member of the owner's organization; no tool answers one. Never say one was answered unless a tool result shows it.
- The service holds the flow state and promises. Keep no second list on this computer, and never work out a date, a count or a ranking yourself.
- Claim a bot step before doing its work, and finish with `complete_step` or `fail_step`.
- Never place a password, API key, token or other secret in any flow definition, input or step output.
