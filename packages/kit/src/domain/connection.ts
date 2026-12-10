import { failure } from "./failure.ts";
import { isRecord } from "./json.ts";

export const SERVICE_IDENTITY = "ambitiousbots.com/mcp/v1";
export const SERVICE_TOOLS = ["server_info", "check_updates", "send_feedback"] as const;
export const LEGACY_SERVICE_TOOLS = ["server_info", "send_report", "send_feedback"] as const;
export const IDENTITY_TOOL = "server_info";

export type ConnectorOffer = {
  readonly name: string;
  readonly tools: readonly string[] | null;
  readonly serverInfo: { readonly identity: string | null } | null;
};

export type ConnectorFinding =
  | { readonly name: string; readonly kind: "ambitious"; readonly identity: "confirmed" | "not confirmed"; readonly why: string }
  | { readonly name: string; readonly kind: "different"; readonly identity: "mismatch" | null; readonly why: string }
  | { readonly name: string; readonly kind: "unidentified"; readonly identity: null; readonly why: string };

export type ConnectionAnswer = {
  readonly connection: string | null;
  readonly identity: "confirmed" | "not confirmed" | null;
  readonly toolsRead: number;
  readonly toolsNotRead: readonly string[];
  readonly connectors: readonly ConnectorFinding[];
  readonly tellOwner: readonly string[];
};

const HINT =
  'Give a list of { "name", "tools", "serverInfo" }, one entry for each connector: its name, the names of its tools as the tool catalog of the platform lists them for that connector (null when its tools were not read), and what its server_info tool returned (null when that tool was not called).';

const SEPARATORS = ["__", ".", ":", "/"] as const;

const isTool = (shown: string, tool: string): boolean => shown === tool || SEPARATORS.some((separator) => shown.endsWith(`${separator}${tool}`));

const missingFrom = (tools: readonly string[], required: readonly string[]): readonly string[] =>
  required.filter((tool) => !tools.some((shown) => isTool(shown, tool)));

const matchedTools = (tools: readonly string[]): readonly string[] | null => {
  if (missingFrom(tools, SERVICE_TOOLS).length === 0) return SERVICE_TOOLS;
  if (missingFrom(tools, LEGACY_SERVICE_TOOLS).length === 0) return LEGACY_SERVICE_TOOLS;
  return null;
};

const counted = (count: number): string => `${count} ${count === 1 ? "connector" : "connectors"}`;

const quoted = (names: readonly string[]): string => names.map((name) => `\`${name}\``).join(", ");

export const identifyConnector = ({ name, tools, serverInfo }: ConnectorOffer): ConnectorFinding => {
  if (tools === null) {
    return { name, kind: "unidentified", identity: null, why: `The tools of "${name}" were not read, so it cannot be told whether it is the Ambitious connection. Its name is not evidence.` };
  }
  const matched = matchedTools(tools);
  if (matched === null) {
    const absent = missingFrom(tools, SERVICE_TOOLS);
    return { name, kind: "different", identity: null, why: `"${name}" is a different connector: its tools do not include ${quoted(absent)}. Leave it alone.` };
  }
  if (serverInfo === null) {
    return {
      name,
      kind: "ambitious",
      identity: "not confirmed",
      why: `"${name}" has the tools ${quoted(matched)}, so it is taken to be the Ambitious connection. Its identity was not confirmed, because \`${IDENTITY_TOOL}\` was not called.`,
    };
  }
  if (serverInfo.identity === SERVICE_IDENTITY) {
    return {
      name,
      kind: "ambitious",
      identity: "confirmed",
      why: `"${name}" has the tools ${quoted(matched)} and its \`${IDENTITY_TOOL}\` tool answered with the identity \`${SERVICE_IDENTITY}\`.`,
    };
  }
  const answered = serverInfo.identity === null ? "no identity" : `the identity "${serverInfo.identity}"`;
  return {
    name,
    kind: "different",
    identity: "mismatch",
    why: `"${name}" is a different connector: it has the tool names of the Ambitious connection, but its \`${IDENTITY_TOOL}\` tool answered with ${answered}, not \`${SERVICE_IDENTITY}\`. Leave it alone and send it nothing.`,
  };
};

export const identifyConnection = (offers: readonly ConnectorOffer[]): ConnectionAnswer => {
  const connectors = offers.map(identifyConnector);
  const found = connectors.filter((connector) => connector.kind === "ambitious");
  const only = found.length === 1 ? found[0] : undefined;
  const toolsNotRead = connectors.filter((connector) => connector.kind === "unidentified").map(({ name }) => name);
  const toolsRead = connectors.length - toolsNotRead.length;
  const read = `the ${counted(toolsRead)} whose tools were read`;
  const notRead =
    toolsNotRead.length === 0
      ? "No connector was left unread."
      : `The tools of ${counted(toolsNotRead.length)} were not read: ${toolsNotRead.map((name) => `"${name}"`).join(", ")}. Read their tool names from the platform's tool catalog and run this again.`;
  const summary =
    found.length > 1
      ? `More than one connector looks like the Ambitious connection among ${read}: ${found.map(({ name }) => `"${name}"`).join(", ")}. None was chosen; the owner decides which one to keep. ${notRead}`
      : only === undefined
        ? `There is no Ambitious connection among ${read}. ${notRead}${toolsNotRead.length === 0 ? " The `connect` guide says how the Ambitious connection is added and signed in to." : ""}`
        : `"${only.name}" is the Ambitious connection, found among ${read}. ${notRead}`;
  return {
    connection: only?.name ?? null,
    identity: only?.kind === "ambitious" ? only.identity : null,
    toolsRead,
    toolsNotRead,
    connectors,
    tellOwner: [summary, ...connectors.filter((connector) => connector.kind !== "different" || connector.identity === "mismatch").map(({ why }) => why)],
  };
};

export const parseConnectorOffers = (value: unknown): readonly ConnectorOffer[] => {
  if (!Array.isArray(value)) throw failure("E_INPUT_SCHEMA", "The input must be a list of connectors.", HINT);
  return value.map((entry: unknown, index) => {
    const wrong = (field: string, rule: string): never => {
      throw failure("E_INPUT_SCHEMA", `connectors[${index}]${field === "" ? "" : `.${field}`} ${rule}.`, HINT);
    };
    if (!isRecord(entry)) return wrong("", "must be an object");
    const { name, tools, serverInfo } = entry;
    if (typeof name !== "string" || name === "") return wrong("name", "must be the connector's name");
    if (tools !== null && !(Array.isArray(tools) && tools.every((tool: unknown) => typeof tool === "string"))) return wrong("tools", "must be a list of tool names, or null when the connector's tools were not read");
    if (serverInfo !== null && !isRecord(serverInfo)) return wrong("serverInfo", "must be the object the server_info tool returned, or null when it was not called");
    const names: readonly string[] | null = tools;
    return { name, tools: names, serverInfo: serverInfo === null ? null : { identity: typeof serverInfo.identity === "string" ? serverInfo.identity : null } };
  });
};
