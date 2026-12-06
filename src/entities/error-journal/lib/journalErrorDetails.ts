import type { JournalErrorDetails } from "../model/details";
import { readHttpStatus, readProperty, unreadable } from "./readProperty";
import { createRedactor, privateEnvSecrets } from "./redact";

const hidden = "[приховано]";
const notRead = "[не прочитано]";
const nested = "[вкладені дані скорочено]";
const repeated = "[повторне посилання]";
const secretKey = /token|password|secret|authorization|cookie|api.?key/i;
const privateRequestKey = /^(config|headers|request)$/i;
const urlCredentials = /^((?:[a-z][a-z\d+.-]*:)?\/\/)([^/?#]*@)/i;
const discoveryDepth = 64;
const discoveryNodes = 50_000;

class IncompleteDiscovery extends Error {}

function getKeys(value: object) {
  try {
    return Object.keys(value);
  } catch {
    return undefined;
  }
}

export function journalErrorDetails(
  error: unknown,
  extraSecrets: readonly string[] = [],
): JournalErrorDetails {
  try {
    const secrets = new Set(
      [...extraSecrets, ...privateEnvSecrets()].filter((value) => value.length > 0),
    );
    const seen = new WeakSet<object>();

    let redact = createRedactor(secrets);
    let redactedCount = secrets.size;

    function cleanText(value: string) {
      // Credentials found while walking the error extend the set; rebuild the pattern then.
      if (secrets.size !== redactedCount) {
        redact = createRedactor(secrets);
        redactedCount = secrets.size;
      }
      return redact(value)
        .replace(/\bBearer\s+[^\s"'<>]+/gi, `Bearer ${hidden}`)
        .replace(/\beyJ[\w-]+\.[\w-]+\.[\w-]+\b/g, hidden)
        .replace(
          /\b(token|password|secret|authorization|cookie|api[_-]?key)["']?\s*[=:]\s*("[^"]*"|'[^']*'|[^\s,;<>]+)/gi,
          `$1=${hidden}`,
        );
    }

    // Discovery reaches deeper than the shown details, within a budget. Past it the details are not
    // kept at all: a shown message could repeat a value that was not found.
    let discoveredNodes = 0;
    function visitForDiscovery(depth: number) {
      discoveredNodes += 1;
      if (depth > discoveryDepth || discoveredNodes > discoveryNodes)
        throw new IncompleteDiscovery();
    }

    function addHeaderValue(value: unknown) {
      if (typeof value !== "string" || !value) return;
      secrets.add(value);
      const bearer = /^Bearer\s+(.+)$/i.exec(value)?.[1];
      if (bearer) secrets.add(bearer);
    }

    function headersSecrets(headers: unknown) {
      if (!headers || typeof headers !== "object") return;
      for (const key of getKeys(headers) ?? []) {
        if (!secretKey.test(key)) continue;
        const value = readProperty(headers, key);
        if (Array.isArray(value)) collectLeaves(value, 0, new WeakSet<object>());
        else addHeaderValue(value);
      }
    }

    function collectCredentials(value: unknown, depth: number, visited: WeakSet<object>) {
      if (value === null || typeof value !== "object" || visited.has(value)) return;
      visitForDiscovery(depth);
      visited.add(value);
      for (const key of getKeys(value) ?? []) {
        if (privateRequestKey.test(key)) continue;
        const field = readProperty(value, key);
        // A secret key gets its own visits: an ordinary key may have reached the same object first.
        if (secretKey.test(key)) collectLeaves(field, depth + 1, new WeakSet<object>());
        else collectCredentials(field, depth + 1, visited);
      }
    }

    // Every string under a secret key is a credential, however deeply it is nested.
    function collectLeaves(value: unknown, depth: number, visited: WeakSet<object>) {
      if (typeof value === "string") {
        addHeaderValue(value);
        return;
      }
      if (value === null || typeof value !== "object" || visited.has(value)) return;
      visitForDiscovery(depth);
      visited.add(value);
      for (const key of getKeys(value) ?? [])
        collectLeaves(readProperty(value, key), depth + 1, visited);
    }

    /** Collects the credentials of one error and returns what its details are built from. */
    function collectFrom(value: object, crmCause: boolean) {
      const axios = readProperty(value, "isAxiosError") === true;
      const response = readProperty(value, "response");
      const config = axios ? readProperty(value, "config") : undefined;
      headersSecrets(readProperty(config, "headers"));
      const endpointValue =
        (axios ? readProperty(config, "url") : undefined) ?? readProperty(value, "endpoint");
      if (typeof endpointValue === "string") {
        const credentials = urlCredentials.exec(endpointValue)?.[2]?.slice(0, -1);
        if (credentials) {
          for (const credential of credentials.split(":")) {
            if (credential) secrets.add(credential);
          }
        }
      }
      const data = axios
        ? response === unreadable
          ? unreadable
          : readProperty(response, "data")
        : crmCause
          ? response
          : undefined;
      collectCredentials(data, 0, new WeakSet<object>());
      return { axios, response, endpointValue, data };
    }

    // Continues the count of the shown chain: the depth limit covers the whole chain of causes.
    function discoverChain(value: unknown, startDepth: number, crmCause: boolean) {
      const visited = new WeakSet<object>();
      let current = value;
      let isCrm = crmCause;
      for (let depth = startDepth; current && typeof current === "object"; depth += 1) {
        if (visited.has(current)) return;
        visitForDiscovery(depth);
        visited.add(current);
        collectFrom(current, isCrm);
        const cause = readProperty(current, "cause");
        isCrm = typeof readProperty(cause, "endpoint") === "string";
        current = cause;
      }
    }

    function serialize(value: unknown, depth: number): unknown {
      if (value === unreadable) return notRead;
      if (depth > 8) return nested;
      if (typeof value === "string" || typeof value === "bigint") return cleanText(String(value));
      if (typeof value === "number") {
        const text = cleanText(String(value));
        return text === String(value) ? value : text;
      }
      if (value === null || typeof value === "boolean" || value === undefined) return value;
      if (typeof value !== "object") return notRead;
      if (seen.has(value)) return repeated;
      seen.add(value);
      if (Array.isArray(value)) {
        const length = readProperty(value, "length");
        return typeof length === "number"
          ? Array.from({ length }, (_, index) => serialize(readProperty(value, index), depth + 1))
          : notRead;
      }
      const keys = getKeys(value);
      if (!keys) return notRead;
      return Object.fromEntries(
        keys
          .filter((key) => !privateRequestKey.test(key))
          .map((key) => [
            cleanText(key),
            secretKey.test(key) ? hidden : serialize(readProperty(value, key), depth + 1),
          ]),
      );
    }

    function details(
      value: unknown,
      depth: number,
      crmCause = false,
    ): JournalErrorDetails | string {
      if (value === unreadable) return notRead;
      if (depth > 8) {
        // Not shown, but a deeper cause can hold a value that a shown message repeats.
        discoverChain(value, depth, crmCause);
        return nested;
      }
      if (typeof value === "string") return cleanText(value);
      if (!value || typeof value !== "object") return {};
      if (seen.has(value)) return repeated;
      seen.add(value);

      const { axios, response, endpointValue, data } = collectFrom(value, crmCause);
      const cause = readProperty(value, "cause");
      const causeDetails =
        cause === undefined
          ? undefined
          : details(cause, depth + 1, typeof readProperty(cause, "endpoint") === "string");
      const output: JournalErrorDetails = {};
      for (const field of ["name", "message", "code"] as const) {
        const text = readProperty(value, field);
        if (text === unreadable) output[field] = notRead;
        else if (typeof text === "string") output[field] = cleanText(text);
      }
      const status = axios ? readProperty(response, "status") : readProperty(value, "httpStatus");
      const httpStatus = readHttpStatus(status);
      if (status === unreadable) output.httpStatus = notRead;
      else if (httpStatus !== undefined) output.httpStatus = httpStatus;
      if (endpointValue === unreadable) output.endpoint = notRead;
      else if (typeof endpointValue === "string") {
        const endpoint = endpointValue.split(/[?#]/, 1)[0]?.replace(urlCredentials, "$1");
        if (endpoint) output.endpoint = cleanText(endpoint);
      }
      if (data !== undefined) output.response = serialize(data, depth + 1);
      if (causeDetails !== undefined) output.cause = causeDetails;
      return output;
    }

    const result = details(error, 0);
    return typeof result === "string" ? { message: result } : result;
  } catch {
    return { message: notRead };
  }
}
