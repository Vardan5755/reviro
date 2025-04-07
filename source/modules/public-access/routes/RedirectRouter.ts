import { InstantiationError } from "@errors/InstantiationError";
import {
    RedirectControllerImpl
} from "@modules/public-access/controllers/impl/RedirectControllerImpl";
import {
    RedirectMiddlewares
} from "@modules/public-access/routes/io/RedirectMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";
import { RedirectController } from "../controllers/RedirectController";

/**
 * Class representing the router for public redirect-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class RedirectRouter extends CustomRouter
{
    /**
     * The singleton instance of `RedirectRouter`.
     * */
    private static instance: RedirectRouter;

    /**
     * The redirectController instance for handling redirect-related requests.
     */
    private readonly redirectController: RedirectController;

    /**
     * Creates an instance of `RedirectRouter`.
     * Initializes the router with the provided redirectController.
     *
     * @param {redirectController} controller - The redirectController instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: RedirectController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RedirectRouter.getInstance() instead of new.");
        }

        super();
        this.redirectController = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of RedirectRouter.
     *
     * @returns The singleton instance of RedirectRouter.
     */
    public static getInstance(): RedirectRouter
    {
        if (!RedirectRouter.instance)
        {
            RedirectRouter.instance = new RedirectRouter(RedirectControllerImpl.getInstance(), Enforce);
        }

        return RedirectRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Route to redirect to the qr-code page.
         */
        this.route("/:item_slug([a-zA-Z0-9-_]+)/:batch_number(\\d+)")
            .get(...RedirectMiddlewares.redirect.redirectMiddlewares, this.redirectController.redirectHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
