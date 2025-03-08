import { LoginManager } from "@config/auth/LoginManager";
import { AxiosManager } from "@config/axios/AxiosManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { InitAuthManager } from "@config/init/auth/InitAuthManager";
import { JobStarterManager } from "@config/job/JobStarterManager";
import { EmailManager } from "@config/messaging/email/EmailManager";
import { SocketManager } from "@config/messaging/socket/SocketManager";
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
    StripeManager.getInstance(),
    EmailManager.getInstance(),
    AxiosManager.getInstance(),
    SocketManager.getInstance(),
    InitAuthManager.getInstance(),
    JobStarterManager.getInstance()
).listen();
