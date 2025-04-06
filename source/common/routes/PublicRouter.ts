import { InstantiationError } from "@errors/InstantiationError";
import { RedirectRouter } from "@modules/public-access/routes/RedirectRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the Public router.
 * Extends the `CustomRouter` to define public api routes.
 */
export class PublicRouter extends CustomRouter
{
    /**
     * The singleton instance of `PublicRouter`.
     */
    private static instance: PublicRouter;

    /**
     * Creates an instance of `PublicRouter`.
     * Initializes the router wit all endpoints.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use PublicRouter.getInstance() instead of new.");
        }

        super();

        /**
         * Use the `RedirectRouter` for handling `/` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/", RedirectRouter.getInstance());
    }

    /**
     * Returns the singleton instance of `PublicRouter`.
     * If the instance does not exist, it creates one.
     */
    public static getInstance(): PublicRouter
    {
        if (!PublicRouter.instance)
        {
            PublicRouter.instance = new PublicRouter(Enforce);
        }

        return PublicRouter.instance;
    }
}

function Enforce(): void
{
}
