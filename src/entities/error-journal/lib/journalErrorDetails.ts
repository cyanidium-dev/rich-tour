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

    function headersSecrets(headers: unknown) {
      if (!headers || typeof headers !== "object") return;
      for (const key of getKeys(headers) ?? []) {
        if (!secretKey.test(key)) continue;
        const value = readProperty(headers, key);
        if (typeof value !== "string" || !value) continue;
        secrets.add(value);
        const bearer = /^Bearer\s+(.+)$/i.exec(value)?.[1];
        if (bearer) secrets.add(bearer);
      }
    }

    function collectCredentials(value: unknown, depth: number, visited: WeakSet<object>) {
      if (depth > 8 || value === null || typeof value !== "object" || visited.has(value)) return;
      visited.add(value);
      for (const key of getKeys(value) ?? []) {
        if (privateRequestKey.test(key)) continue;
        const field = readProperty(value, key);
        if (secretKey.test(key)) collectLeaves(field, depth + 1, visited);
        else collectCredentials(field, depth + 1, visited);
      }
    }

    // Every string under a secret key is a credential, however deeply it is nested.
    function collectLeaves(value: unknown, depth: number, visited: WeakSet<object>) {
      if (typeof value === "string") {
        if (value) secrets.add(value);
        return;
      }
      if (depth > 8 || value === null || typeof value !== "object" || visited.has(value)) return;
      visited.add(value);
      for (const key of getKeys(value) ?? [])
        collectLeaves(readProperty(value, key), depth + 1, visited);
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
      if (depth > 8) return nested;
      if (typeof value === "string") return cleanText(value);
      if (!value || typeof value !== "object") return {};
      if (seen.has(value)) return repeated;
      seen.add(value);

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
      collectCredentials(data, depth, new WeakSet<object>());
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
