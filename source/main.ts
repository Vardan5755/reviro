import { LoginManager } from "@config/auth/LoginManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { GooglePlacesManager } from "@config/google-places/GooglePlacesManager";
import { InitAuthManager } from "@config/init/auth/InitAuthManager";
import { EmailManager } from "@config/messaging/email/EmailManager";
import { RabbitManager } from "@config/rabbit/RabbitManager";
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
    RabbitManager.getInstance(),
    LoginManager.getInstance(),
    GooglePlacesManager.getInstance(),
    StripeManager.getInstance(),
    EmailManager.getInstance(),
    InitAuthManager.getInstance()
).listen();
