import { buildApp } from "./app";
import { env } from "./env";

const app = await buildApp();

try {
  await app.listen({ port: env.PORT, host: "127.0.0.1" });
} catch (error) {
  app.log.error(error);
  process.exit(1);
}

for (const signal of ["SIGINT", "SIGTERM"] as const) {
  process.on(signal, () => {
    void app.close().then(() => process.exit(0));
  });
}
