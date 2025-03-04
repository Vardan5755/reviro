import { InstantiationError } from "@errors/InstantiationError";
import {
    TemplateControllerImpl
} from "@modules/location-service/controllers/template/impl/TemplateControllerImpl";
import {
    TemplateController
} from "@modules/location-service/controllers/template/TemplateController";
import {
    TemplateMiddlewares
} from "@modules/location-service/routes/template/io/TemplateMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for template-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class TemplateRouter extends CustomRouter
{
    /**
     * The singleton instance of `TemplateRouter`.
     * */
    private static instance: TemplateRouter;

    /**
     * The controller instance for handling template-related requests.
     */
    private readonly controller: TemplateController;

    /**
     * Creates an instance of `TemplateRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {TemplateController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: TemplateController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use TemplateRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of TemplateRouter.
     *
     * @returns The singleton instance of TemplateRouter.
     */
    public static getInstance(): TemplateRouter
    {
        if (!TemplateRouter.instance)
        {
            TemplateRouter.instance = new TemplateRouter(TemplateControllerImpl.getInstance(), Enforce);
        }

        return TemplateRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/:location_id")
            .all(...TemplateMiddlewares.common.idRouteMiddlewares)
            .get(...TemplateMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByLocationId);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
