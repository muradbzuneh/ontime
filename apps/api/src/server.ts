import http from "node:http";
import { env } from "./config/env.js";
import { logger } from "./config/logger.js";
import { app } from "./app.js";

const server = http.createServer(app);

server.listen(env.PORT, () => {
  logger.info(
    {
      port: env.PORT,
      env: env.NODE_ENV,
      tz: env.TZ,
      docsUrl: `${env.API_PUBLIC_URL}/docs`,
      openApiUrl: `${env.API_PUBLIC_URL}/openapi.json`,
    },
    `ontime-api listening on port ${env.PORT}`,
  );
});

function shutdown(signal: string): void {
  logger.info({ signal }, "Shutting down HTTP server...");
  server.close((err) => {
    if (err) {
      logger.error({ err }, "Error during HTTP server shutdown");
      process.exit(1);
    }
    logger.info("HTTP server closed cleanly");
    process.exit(0);
  });
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

process.on("unhandledRejection", (reason) => {
  logger.error({ err: reason }, "Unhandled promise rejection");
});

process.on("uncaughtException", (err) => {
  logger.fatal({ err }, "Uncaught exception, exiting");
  process.exit(1);
});
