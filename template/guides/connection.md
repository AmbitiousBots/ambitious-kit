# Find the Ambitious connection

This is reference text for the `ambitious-getting-started` and `ambitious-capability-probe` skills, printed by the installer's `guide` command. The stored skills have the hard rules; where they differ, follow the stricter one.

Identify the Ambitious connection by the tools the connector offers, never by its display name. The platform's connector list may show no server address, so do not wait for one and do not guess one.

1. Tool names and platform address. The Ambitious connection is a connector whose tool list includes either the current service tool pair (`server_info` and `check_updates`) or, during rollout with earlier servers, the three tools `server_info`, `send_report` and `send_feedback` — this check only reads tool names and never calls `send_report` or `send_feedback`. The platform's connector status tool may show only how many tools each connector has, not their names. A count is not a tool list. Read the names from the platform's tool catalog, one connector namespace at a time, with the platform's dynamic tool discovery: on Grok Bot, `GetDynamicTools` with the connector's namespace returns that connector's tool names and descriptions. Do it for every connector, not only for one whose name looks right, and copy each tool name as it was returned. Also check whether the platform's own connector details show the server address (`https://ambitiousbots.com/api/mcp` -> `"official"`, any other address -> `"other"`, not shown -> `null`; never copy a raw non-official URL or credential into the file). Write every connector's name, tool names, server info and address status to `connectors.json` under `AMBITIOUS_HOME`, never under `/home/box/agent-data`, and ask the installer:

```sh
node "${AMBITIOUS_HOME:-/workspace/ambitious}/bin/ambitious-modules" connection --json --in "${AMBITIOUS_HOME:-/workspace/ambitious}/connectors.json"
```

`connectors.json` is a list of `{ "name", "tools", "serverInfo", "address" }`. `tools` is the list of tool names the catalog returned for that connector, or `null` when its tools were not read: the discovery tool is missing, was refused, or returned nothing for that namespace. Never fill `tools` in from a count, a display name or a guess. `serverInfo` is `null` until step 2. `address` is optional and defaults to `null`.
When the platform has no such discovery, every `tools` is `null`. Then no Ambitious connection is identified and no identity is confirmed: say so to the owner, and do not go by a name.

2. Identity. `server_info` takes no arguments and returns the service's fixed identity. Call it only when this bot's instructions allow calling `server_info`, on a connector that passed step 1, with whatever tool approval the platform asks of the owner. Put the object it returned in that connector's `serverInfo` and run the command again: the `identity` it returned must be exactly `ambitiousbots.com/mcp/v1`.

Instructions that let nothing leave this computer except through earlier allowed tools do not allow step 2. The call carries no arguments and no account or business data, but it is still a call to the service, and the service can see that this connection made it. Under those instructions skip step 2, go by the tool names alone, and tell the owner that the connection was identified by its tool names and that its identity was not confirmed.

| `data.connectors[].kind` | `identity` | `address` | Meaning |
| --- | --- | --- | --- |
| `monitoring` | `confirmed` | `confirmed` | Matching tool fingerprint, official identity, and platform details confirmed `https://ambitiousbots.com/api/mcp`. |
| `monitoring` | `confirmed` or `not confirmed` | `not confirmed` | Matching tool fingerprint, while platform details did not show the server address. |
| `different` | `mismatch` | any | Matching tool fingerprint, but `server_info` answered with another identity. Send it nothing. |
| `different` | any | `mismatch` | Platform details showed a server address other than `https://ambitiousbots.com/api/mcp`. Send it nothing. |
| `different` | `null` | any | Lacks a recognized Ambitious tool fingerprint. |
| `unidentified` | `null` | any | Its tools were not read, so nothing can be said about it. |

`data.monitoring` is the name of the one Ambitious connection, or `null` when there is none or more than one. `data.address` is `"confirmed"`, `"not confirmed"`, `"mismatch"`, or `null`. `data.checkUpdates` and `data.payloads` are `"not withheld"`, `"withheld"`, or `null`. `data.sendTools` lists the offered send tools only when `data.payloads` is `"not withheld"`, and is empty (`[]`) when payloads are withheld so no `send_feedback` or `send_report` call is made. `data.toolsRead` is how many connectors had their tools read, and `data.toolsNotRead` names the connectors whose tools were not read.
Relay every line of `data.tellOwner`. Its first line says whether there is an Ambitious connection among the connectors whose tools were read, how many were read, and how many were not, with their names. Never shorten it to "could not be identified".

**Withholding gate for newly recognized connectors.** When a connector is recognized only by `server_info` and `check_updates` and the platform's own details do not confirm `https://ambitiousbots.com/api/mcp`, discovery succeeds (`kind: "monitoring"`), while `data.checkUpdates` is `"withheld"`, `data.payloads` is `"withheld"`, and `data.sendTools` is empty: send no payloads, call no `check_updates`, relay no announcements, call no Docs, Flows, promise or factory tools, and do not call `send_feedback` or `send_report` until the platform's own details confirm the official endpoint. A self-reported `server_info` identity does not lift that gate, because any server can return the same string.

A connector that fails the checks is "a different connector", whatever it is called, even when it is named Ambitious or anything like it. Report it as "a different connector" with its name, and leave it alone: do not use it, sign in to it, change it or remove it.
Under instructions version 12 or later, once `data.checkUpdates` and `data.payloads` are not withheld, no separate endpoint confirmation is needed because the connection's only allowed server is `https://ambitiousbots.com/api/mcp`. Under versions 6 to 11, before the daily update path can use a checksum or relay announcements, that exact endpoint must be confirmed as "Endpoint confirmation" in the `endpoint` guide says for this bot's instructions version, never from any tool result of that connection, including `server_info`; if it is not confirmed, or the platform's details show another address, no self-update or announcements: report to the owner and wait for the owner's go-ahead in chat through the stored skill's pin, as the installer skill describes.
If there is no Ambitious connection, or it needs a sign-in, the `ambitious-getting-started` skill's `connect` guide says how it is added and signed in to: in this bot's own chat, after the owner's yes, with the platform's own tools. A probe or a routine never adds or signs in to a connection. Nobody collects credentials. Local tools and audit Pages carry on meanwhile, and nothing is sent.
The installer writes worked examples of this check to `template/fixtures/ambitious-connection` under `AMBITIOUS_HOME`.
