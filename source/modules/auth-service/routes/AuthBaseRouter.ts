import { InstantiationError } from "@errors/InstantiationError";
import { AuthRouter } from "@modules/auth-service/routes/auth/AuthRouter";
import {
    LocalLoginRouter
} from "@modules/auth-service/routes/local/LocalLoginRouter";
import {
    OAuthLoginRouter
} from "@modules/auth-service/routes/oauth/OAuthLoginRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

export class AuthBaseRouter extends CustomRouter
{
    /**
     * The singleton instance of `AuthBaseRouter`.
     * */
    private static instance: AuthBaseRouter;

    /**
     * Creates an instance of `AuthBaseRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use AuthBaseRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of AuthBaseRouter.
     *
     * @returns The singleton instance of AuthBaseRouter.
     */
    public static getInstance(): AuthBaseRouter
    {
        if (!AuthBaseRouter.instance)
        {
            AuthBaseRouter.instance = new AuthBaseRouter(Enforce);
        }

        return AuthBaseRouter.instance;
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
        this.use("/local", LocalLoginRouter.getInstance());

        /**
         * Use the `OAuthRouter` for handling `/oauth` endpoint.
         *
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/oauth", OAuthLoginRouter.getInstance());
    }
}

function Enforce(): void
{
}
