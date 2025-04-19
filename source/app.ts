import { Constants } from "@common/io/Constants";
import { CustomServer } from "@common/io/IServer";
import {
    error404Handler,
    errorPageHandler
} from "@common/middleware/CommonMiddleware";
import {
    setupPrometheusMonitoring
} from "@common/middleware/PrometheusMiddleware";
import { ApiRouter } from "@common/routes/ApiRouter";
import { PublicRouter } from "@common/routes/PublicRouter";
import { PostgresManager } from "@config/db/PostgresManager";
import {
    SocketEventManager
} from "@config/messaging/socket/SocketEventManager";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { ServiceManager } from "@config/ServiceManager";
import { CorsUtils } from "@utils/cors/CorsUtils";
import { createLogger } from "@utils/logger/Log";
import bodyParser from "body-parser";
import cookieParser from "cookie-parser";
import dotenv from "dotenv";
import express, { Express } from "express";
import session from "express-session";
// import fs from "fs";
import * as http from "node:http";
import {
    Server as HttpServer,
    IncomingMessage,
    ServerResponse
} from "node:http";
// import * as https from "node:https";
import { Server as HttpsServer } from "node:https";
import path from "node:path";
import passport from "passport";
import pino from "pino";
import Config from "./config/system-config/Config";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * Class representing the main application.
 * This class sets up the Express application, middleware, routes, and manages the server lifecycle.
 */
export class App
{
    /**
     * The Express application instance.
     * @private
     */
    private readonly app: Express;

    /**
     * The HTTPS server instance.
     * @private
     */
    private server: HttpsServer | HttpServer;

    /**
     * The service managers for the application.
     * @private
     */
    private serviceManagers: ServiceManager[];

    // /**
    //  * Paths to the SSL certificates for different environments.
    //  * @private
    //  */
    // private readonly paths: Record<string, string> = {
    //     development: path.join(__dirname, "..", "certificates/development"),
    //     staging: path.join(__dirname, "..", "certificates/staging"),
    //     production: path.join(__dirname, "..", "certificates/production")
    // };

    /**
     * Creates an instance of `App`.
     * Initializes the Express application and managers.
     *
     * @param {ServiceManager[]} serviceManagers - The service managers to use for the application.
     */
    constructor(...serviceManagers: ServiceManager[])
    {
        this.app = express();
        this.initializeApp();
        this.server = this.createServer();
        this.serviceManagers = serviceManagers;
    }

    /**
     * Starts the Express server and initializes the managers.
     */
    public async listen(): Promise<void>
    {
        const port: number = parseInt(process.env.APP_PORT) || Config.getInstance().appConfig.port;

        try
        {
            await this.initializeManagers();

            this.server.listen(port, async (): Promise<void> =>
            {
                await PostgresManager.getInstance().sequelize.sync({ force: false })
                    .then((): void => logger.info("Database & tables created!"))
                    .catch((error: Error): void => logger.error(`Failed to sync models: ${error.message}`));

                logger.info(`Server is running on port ${port}`);
            });

            process.on(Constants.SIGINT, this.shutdown.bind(this));
            process.on(Constants.SIGTERM, this.shutdown.bind(this));
        }
        catch (error)
        {
            logger.error(`Failed to initialize services or start the server: ${error.message}`);
            process.exit(1);
        }
    }

    /**
     * Creates an HTTP or HTTPS server based on the environment.
     *
     * @returns {CustomServer} The server instance created.
     */
    private createServer(): CustomServer
    {
        // const env: string = process.env.NODE_ENV || Constants.DEVELOPMENT;
        // const path: string = this.paths[env];
        //
        // if (env === Constants.PRODUCTION)
        // {
        //     const options: https.ServerOptions = {
        //         key: fs.readFileSync(`${path}/private-key.pem`),
        //         cert: fs.readFileSync(`${path}/certificate.pem`)
        //     };
        //
        //     return https.createServer(options, this.app);
        // }

        return http.createServer(this.app);
    }

    /**
     * Initializes the Express application.
     */
    private initializeApp(): void
    {
        this.setupMiddlewares();
        this.setupRoutes();
    }

    /**
     * Sets up the middleware for the Express application.
     */
    private setupMiddlewares(): void
    {
        const requestBodyLimit: string = process.env.REQUEST_BODY_LIMIT || Config.getInstance().commonConfig.request_body_limit;

        this.app.use(
            bodyParser.json({
                verify: function(req: IncomingMessage, _res: ServerResponse, buf: Buffer): void
                {
                    req["rawBody"] = buf;
                },
                limit: requestBodyLimit
            })
        );
        this.app.use(express.json({ limit: requestBodyLimit }));
        this.app.use(bodyParser.json({ limit: requestBodyLimit }));
        this.app.use(bodyParser.urlencoded({ extended: true, limit: requestBodyLimit }));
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
        this.app.use(CorsUtils.setupCors());
    }

    /**
     * Sets up the routes for the Express application.
     */
    private setupRoutes(): void
    {
        this.initializeStaticPaths();

        this.app.use("/api/v1", ApiRouter.getInstance().getRouter());
        this.app.use("/", PublicRouter.getInstance().getRouter());

        setupPrometheusMonitoring(this.app);

        this.app.use(error404Handler);
        this.app.use(errorPageHandler);
    }

    /**
     * Initializes managers with parallel execution
     * while ensuring SocketManager is initialized first.
     */
    private async initializeManagers(): Promise<void>
    {
        const socketManager: ServiceManager = this.serviceManagers.find((manager: ServiceManager): boolean => manager instanceof SocketManager);

        if (socketManager)
        {
            await socketManager.initialize(this.server);
        }

        await Promise.all(
            this.serviceManagers
                .filter((manager: ServiceManager): boolean => !(manager instanceof SocketManager))
                .map((manager: ServiceManager): Promise<void> => manager.initialize(this.server))
        );

        await SocketEventManager.getInstance().initialize();
    }

    /**
     * Gracefully shuts down the managers and exits the process.
     */
    private async shutdown(): Promise<void>
    {
        await Promise.all(this.serviceManagers.map((serviceManager: ServiceManager): Promise<void> => serviceManager.shutdown()));
        process.exit(0);
    }

    /**
     * Initializes static paths for the Express application.
     */
    private initializeStaticPaths(): void
    {
        this.app.use("/uploads", express.static(path.join(__dirname, "../public/uploads"), { fallthrough: false }));
        this.app.use("/templates", express.static(path.join(__dirname, "../public/templates"), { fallthrough: false }));
        this.app.use("/certificates", express.static(path.join(__dirname, "../public/certificates"), { fallthrough: false }));
        this.app.use("/assets", express.static(path.join(__dirname, "../assets"), { fallthrough: false }));
    }
}
