import { App } from "./app";
import { PostgresManager } from "./config/db/PostgresManager";
import { RedisManager } from "./config/redis/RedisManager";
import { GoogleSSOManager } from "./config/auth/sso/GoogleSSOManager";
import { GooglePlacesManager } from "./config/google-places/GooglePlacesManager";
import { BasicAuthManager } from "./config/auth/basic/BasicAuthManager";

/**
 * Entry point of the application.
 * Initializes the App with Postgres and Redis managers and starts the server.
 */
new App(
    PostgresManager.getInstance(),
    RedisManager.getInstance(),
    GoogleSSOManager.getInstance(),
    GooglePlacesManager.getInstance(),
    BasicAuthManager.getInstance()
).listen();
