import express, { Application } from "express";
import pino from "pino";
import cors from "cors";
import bodyParser from "body-parser";
import { createLogger } from "./utils/logger/Log";
import Config from "./config/system-config/Config";
import { error404Handler, errorPageHandler } from "./common/middleware/CommonMiddleware";
import { ApiRouter } from "./common/routes/ApiRouter";
import { ServiceManager } from "./config/ServiceManager";
import session from "express-session";
import passport from "passport";
import { PostgresManager } from "./config/db/PostgresManager";
import cookieParser from "cookie-parser";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing the main application.
 * This class sets up the Express application, middleware, routes, and manages the server lifecycle.
 */
export class App
{
    private app: Application;
    private serviceManagers: ServiceManager[];
    private readonly port: number;

    /**
     * Creates an instance of `App`.
     * Initializes the Express application and managers.
     *
     * @param {ServiceManager[]} serviceManagers - The service managers to use for the application.
     */
    constructor(...serviceManagers: ServiceManager[])
    {
        this.app = express();
        this.port = parseInt(process.env.PORT) || Config.getInstance().appConfig.port;
        this.serviceManagers = serviceManagers;

        this.setupCors();
        this.setupMiddlewares();
        this.setupRoutes();
    }

    /**
     * Sets up the middleware for the Express application.
     */
    private setupMiddlewares(): void
    {
        this.app.use("/api/v1/payment/webhook", express.raw({ type: "application/json" }));
        this.app.use(express.json());
        this.app.use(bodyParser.json());
        this.app.use(bodyParser.urlencoded({ extended: true }));
        this.app.use(cookieParser());
        this.app.use(
            session({
                secret: process.env.SESSION_SECRET || Config.getInstance().authConfig.sessionSecret,
                resave: false,
                saveUninitialized: false
            })
        );
        this.app.use(passport.initialize());
        this.app.use(passport.session());
    }

    /**
     * Sets up the routes for the Express application.
     */
    private setupRoutes(): void
    {
        const apiRouter: ApiRouter = new ApiRouter();
        this.app.use("/api/v1", apiRouter.getRouter());

        this.app.use(error404Handler);
        this.app.use(errorPageHandler);
    }

    /**
     * Starts the Express server and initializes the managers.
     */
    public async listen(): Promise<void>
    {
        try
        {
            await this.initializeManagers();

            this.app.listen(this.port, async () =>
            {
                await PostgresManager.getInstance().sequelizeConfig.sync({ force: false })
                    .then(() => logger.info("Database & tables created!"))
                    .catch((error) => logger.error("Failed to sync models:", error.message));

                logger.info(`Server is running on port ${this.port}`);
            });

            process.on("SIGINT", this.shutdown.bind(this));
            process.on("SIGTERM", this.shutdown.bind(this));
        }
        catch (error)
        {
            logger.error("Failed to initialize services or start the server:", error);
            process.exit(1);
        }
    }

    /**
     * Sets up CORS for the Express application.
     */
    private setupCors(): void
    {
        if (Config.getInstance().appConfig.origins.enabled)
        {
            let allowCors: RegExp[] = [];

            for (let regex of Config.getInstance().appConfig.origins.domains)
            {
                try
                {
                    allowCors.push(new RegExp(regex));
                }
                catch (exception)
                {
                    logger.error(exception);
                }
            }

            if (allowCors.length > 0)
            {
                this.app.use(cors({ optionsSuccessStatus: 200, origin: allowCors }));
            }
            else
            {
                this.app.use(cors({ optionsSuccessStatus: 200, origin: "*" }));
            }
        }
    }

    /**
     * Initializes managers
     */
    private async initializeManagers(): Promise<void>
    {
        await Promise.all(this.serviceManagers.map((serviceManager: ServiceManager): Promise<void> => serviceManager.initialize()));
    }

    /**
     * Gracefully shuts down the managers and exits the process.
     */
    private async shutdown(): Promise<void>
    {
        await Promise.all(this.serviceManagers.map((serviceManager: ServiceManager): Promise<void> => serviceManager.shutdown()));
        process.exit(0);
    }
}
