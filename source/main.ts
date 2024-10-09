import { App } from "./app";
import { PostgresManager } from "./config/db/PostgresManager";
import { RedisManager } from "./config/redis/RedisManager";

/**
 * Entry point of the application.
 * Initializes the App with Postgres and Redis managers and starts the server.
 */
new App(PostgresManager.getInstance(), RedisManager.getInstance()).listen();
