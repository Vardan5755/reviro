import { LoginManager } from "@config/auth/LoginManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { StripeManager } from "@config/stripe/StripeManager";
import { App } from "./app";

/**
 * Entry point of the application.
 * Initializes the App with Postgres and Redis managers and starts the server.
 */
// TODO: Turn on the managers later
new App(
    PostgresManager.getInstance(),
    // RedisManager.getInstance(),
    // RabbitManager.getInstance(),
    LoginManager.getInstance(),
    GooglePlacesManager.getInstance(),
    StripeManager.getInstance()
    // EmailManager.getInstance()
).listen();
