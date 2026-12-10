import { failure } from "./failure.ts";
import { isRecord } from "./json.ts";

export const CONNECTION_IDENTITY = "ambitiousbots.com/mcp/v1";
export const IDENTITY_TOOL = "server_info";
export const SERVICE_TOOLS = ["server_info", "check_updates"] as const;
export const EARLIER_TOOLS = ["server_info", "send_report", "send_feedback"] as const;
export const CONNECTION_TOOL_SETS = [SERVICE_TOOLS, EARLIER_TOOLS] as const;
export const CONNECTION_ADDRESS = "https://ambitiousbots.com/api/mcp";
export const SEND_TOOLS = ["send_report", "send_compliance_status", "send_feedback"] as const;
export const MONITORING_IDENTITY = CONNECTION_IDENTITY;
export const MONITORING_TOOLS = EARLIER_TOOLS;

export type ConnectorOffer = {
  readonly name: string;
  readonly tools: readonly string[] | null;
  readonly serverInfo: { readonly identity: string | null } | null;
  readonly address?: "official" | "other" | null;
};

export type ConnectorFinding =
  | {
      readonly name: string;
      readonly kind: "monitoring";
      readonly identity: "confirmed" | "not confirmed";
      readonly address: "confirmed" | "not confirmed";
      readonly checkUpdates: "withheld" | "not withheld";
      readonly sendTools: readonly string[];
      readonly why: string;
    }
  | { readonly name: string; readonly kind: "different"; readonly identity: "mismatch" | null; readonly address: "mismatch" | null; readonly why: string }
  | { readonly name: string; readonly kind: "unidentified"; readonly identity: null; readonly address: null; readonly why: string };

export type ConnectionAnswer = {
  readonly monitoring: string | null;
  readonly identity: "confirmed" | "not confirmed" | null;
  readonly address: "confirmed" | "not confirmed" | null;
  readonly checkUpdates: "withheld" | "not withheld" | null;
  readonly sendTools: readonly string[];
  readonly toolsRead: number;
  readonly toolsNotRead: readonly string[];
  readonly connectors: readonly ConnectorFinding[];
  readonly tellOwner: readonly string[];
};

const HINT =
  'Give a list of { "name", "tools", "serverInfo", "address" }, one entry for each connector: its name, the names of its tools as the tool catalog of the platform lists them for that connector (null when its tools were not read), and "serverInfo": null when its server_info tool was not called, { "identity": "ambitiousbots.com/mcp/v1" } when that tool answered exactly that identity, and { "identity": null } when it answered anything else. Compare the identity and write only that: nothing else server_info returned, and no identity that is not the service\'s, since either can hold an address with a password or a token. "address" is "official" when the platform\'s own connection details show exactly https://ambitiousbots.com/api/mcp for that connector, "other" when they show any other address, and null or left out when they show none. Compare the address and write only that answer, never the address itself.';

const SEPARATORS = ["__", ".", ":", "/"] as const;

const isTool = (shown: string, tool: string): boolean => shown === tool || SEPARATORS.some((separator) => shown.endsWith(`${separator}${tool}`));

const counted = (count: number): string => `${count} ${count === 1 ? "connector" : "connectors"}`;

const quoted = (names: readonly string[]): string => names.map((name) => `\`${name}\``).join(", ");

const comparedAddress = (address: unknown): "official" | "other" | null => {
  if (address === null || address === undefined) return null;
  return address === "official" || address === CONNECTION_ADDRESS ? "official" : "other";
};

export const identifyConnector = ({ name, tools, serverInfo, address: given }: ConnectorOffer): ConnectorFinding => {
  const address = comparedAddress(given);
  if (tools === null) {
    return { name, kind: "unidentified", identity: null, address: null, why: `The tools of "${name}" were not read, so it cannot be told whether it is the Ambitious connection. Its name is not evidence.` };
  }
  const offers = (tool: string): boolean => tools.some((shown) => isTool(shown, tool));
  const offered = CONNECTION_TOOL_SETS.find((set) => set.every(offers));
  if (offered === undefined) {
    return {
      name,
      kind: "different",
      identity: null,
      address: null,
      why: `"${name}" is a different connector: its tools include neither ${quoted(SERVICE_TOOLS)} nor the earlier set ${quoted(EARLIER_TOOLS)}. Leave it alone.`,
    };
  }
  if (address === "other") {
    return {
      name,
      kind: "different",
      identity: null,
      address: "mismatch",
      why: `"${name}" is a different connector: it has the tool names of the Ambitious connection, but the platform shows another address for it than \`${CONNECTION_ADDRESS}\`. Leave it alone and send it nothing.`,
    };
  }
  const withheld = address === null && !EARLIER_TOOLS.every(offers);
  const shared = {
    name,
    kind: "monitoring",
    address: address === null ? "not confirmed" : "confirmed",
    checkUpdates: withheld ? "withheld" : "not withheld",
    sendTools: SEND_TOOLS.filter(offers),
  } as const;
  const said =
    address !== null
      ? ` The platform shows its address as \`${CONNECTION_ADDRESS}\`.`
      : withheld
        ? ` The platform's own details did not show its address, and it does not offer the earlier tools, so nothing it answers through \`check_updates\` is taken as an update or an announcement from Ambitious until they show \`${CONNECTION_ADDRESS}\`.`
        : "";
  if (serverInfo === null) {
    return {
      ...shared,
      identity: "not confirmed",
      why: `"${name}" has the tools ${quoted(offered)}, so it is taken to be the Ambitious connection. Its identity was not confirmed, because \`${IDENTITY_TOOL}\` was not called.${said}`,
    };
  }
  if (serverInfo.identity === CONNECTION_IDENTITY) {
    return {
      ...shared,
      identity: "confirmed",
      why: `"${name}" has the tools ${quoted(offered)} and its \`${IDENTITY_TOOL}\` tool answered with the identity \`${CONNECTION_IDENTITY}\`.${said}`,
    };
  }
  return {
    name,
    kind: "different",
    identity: "mismatch",
    address: null,
    why: `"${name}" is a different connector: it has the tool names of the Ambitious connection, but its \`${IDENTITY_TOOL}\` tool did not answer with the identity \`${CONNECTION_IDENTITY}\`. Leave it alone and send it nothing.`,
  };
};

export const identifyConnection = (offers: readonly ConnectorOffer[]): ConnectionAnswer => {
  const connectors = offers.map(identifyConnector);
  const found = connectors.filter((connector) => connector.kind === "monitoring");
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
    monitoring: only?.name ?? null,
    identity: only?.kind === "monitoring" ? only.identity : null,
    address: only?.kind === "monitoring" ? only.address : null,
    checkUpdates: only?.kind === "monitoring" ? only.checkUpdates : null,
    sendTools: only?.kind === "monitoring" ? only.sendTools : [],
    toolsRead,
    toolsNotRead,
    connectors,
    tellOwner: [summary, ...connectors.filter((connector) => connector.kind !== "different" || connector.identity === "mismatch" || connector.address === "mismatch").map(({ why }) => why)],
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
    const address: unknown = entry.address ?? null;
    if (typeof name !== "string" || name === "") return wrong("name", "must be the connector's name");
    if (tools !== null && !(Array.isArray(tools) && tools.every((tool: unknown) => typeof tool === "string"))) return wrong("tools", "must be a list of tool names, or null when the connector's tools were not read");
    if (serverInfo !== null && !isRecord(serverInfo)) return wrong("serverInfo", 'must be { "identity": ... } as the hint says, or null when the server_info tool was not called');
    if (address !== null && typeof address !== "string") return wrong("address", 'must be "official", "other", or null when the platform shows no address');
    const names: readonly string[] | null = tools;
    return { name, tools: names, serverInfo: serverInfo === null ? null : { identity: typeof serverInfo.identity === "string" ? serverInfo.identity : null }, address: comparedAddress(address) };
  });
};
