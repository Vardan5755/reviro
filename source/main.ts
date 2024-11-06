import { LocalAuthManager } from "@config/auth/local/LocalAuthManager";
import { GoogleSSOManager } from "@config/auth/sso/GoogleSSOManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { RedisManager } from "@config/redis/RedisManager";
import { StripeManager } from "@config/stripe/StripeManager";
import { App } from "./app";

/**
 * Entry point of the application.
 * Initializes the App with Postgres and Redis managers and starts the server.
 */
new App(
    PostgresManager.getInstance(),
    RedisManager.getInstance(),
    GoogleSSOManager.getInstance(),
    GooglePlacesManager.getInstance(),
    LocalAuthManager.getInstance(),
    StripeManager.getInstance()
).listen();
