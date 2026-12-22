import { buildApp } from "../../src/app";

export type TestApp = Awaited<ReturnType<typeof buildApp>>;

export async function makeApp(): Promise<TestApp> {
  const app = await buildApp();
  await app.ready();
  return app;
}
