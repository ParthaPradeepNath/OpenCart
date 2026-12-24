import http from "node:http";

import type { Express } from "express";
import request from "supertest";

import { buildApp } from "../../src/app";

export type InjectOptions = {
  method: string;
  url: string;
  payload?: unknown;
  headers?: Record<string, string>;
};

export type InjectResponse = {
  statusCode: number;
  headers: http.IncomingHttpHeaders;
  body: unknown;
  text: string;
  json: () => any;
};

export type TestApp = {
  app: Express;
  inject(options: InjectOptions): Promise<InjectResponse>;
  close(): Promise<void>;
};

export async function makeApp(): Promise<TestApp> {
  const app = await buildApp();
  const server = http.createServer(app);

  return {
    app,
    async inject({ method, url, payload, headers }) {
      let probe = request(server)[
        method.toLowerCase() as "get" | "post" | "patch" | "delete" | "put"
      ](url);

      for (const [key, value] of Object.entries(headers ?? {})) {
        probe = probe.set(key, value);
      }
      if (payload !== undefined) {
        probe =
          typeof payload === "string" || Buffer.isBuffer(payload)
            ? probe.send(payload)
            : probe.send(payload as object);
      }

      const result = await probe;
      return {
        statusCode: result.status,
        headers: result.headers,
        body: result.body,
        text: result.text,
        json: () =>
          result.body && Object.keys(result.body as object).length > 0
            ? result.body
            : JSON.parse(result.text || "null"),
      };
    },
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}
