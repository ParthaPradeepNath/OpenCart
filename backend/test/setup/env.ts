const DEFAULT_TEST_DATABASE_URL =
  "postgresql://opencart:opencart@127.0.0.1:5433/opencart_test";

process.env.NODE_ENV = "test";
process.env.DATABASE_URL =
  process.env.TEST_DATABASE_URL ?? DEFAULT_TEST_DATABASE_URL;
process.env.BETTER_AUTH_SECRET ??=
  "opencart-test-secret-do-not-use-in-production";
process.env.BETTER_AUTH_URL ??= "http://localhost:4000";
process.env.ADMIN_ORIGIN ??= "http://localhost:5173";
