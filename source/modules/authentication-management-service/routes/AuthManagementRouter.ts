import { InstantiationError } from "@errors/InstantiationError";
import {
    AuthRouter
} from "@modules/authentication-management-service/routes/auth/AuthRouter";
import {
    LocalRouter
} from "@modules/authentication-management-service/routes/local/LocalRouter";
import {
    OAuthRouter
} from "@modules/authentication-management-service/routes/oauth/OAuthRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

export class AuthManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `AuthManagementRouter`.
     * */
    private static instance: AuthManagementRouter;

    /** Creates an instance of `AuthManagementRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthManagementRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of AuthManagementRouter.
     *
     * @returns The singleton instance of AuthManagementRouter.
     */
    public static getInstance(): AuthManagementRouter
    {
        if (!AuthManagementRouter.instance)
        {
            AuthManagementRouter.instance = new AuthManagementRouter(Enforce);
        }

        return AuthManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `AuthRouter` for handling `/` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/", AuthRouter.getInstance());

        /**
         * Use the `LocalRouter` for handling `/local` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/local", LocalRouter.getInstance());

        /**
         * Use the `OAuthRouter` for handling `/oauth` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/oauth", OAuthRouter.getInstance());
    }
}

function Enforce(): void
{
}
