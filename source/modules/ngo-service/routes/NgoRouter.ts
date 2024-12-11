import { InstantiationError } from "@errors/InstantiationError";
import { NgoMiddlewares } from "@modules/ngo-service/routes/io/NgoMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";
import {
    NgoControllerImpl
} from "source/modules/ngo-service/controllers/impl/NgoControllerImpl";
import {
    NgoController
} from "source/modules/ngo-service/controllers/NgoController";

/**
 * Class representing the router for ngo-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class NgoRouter extends CustomRouter
{
    /**
     * The singleton instance of `NgoRouter`.
     * */
    private static instance: NgoRouter;

    /**
     * The controller instance for handling ngo-related requests.
     */
    private readonly controller: NgoController;

    /** Creates an instance of `NgoRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {NgoController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: NgoController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use NgoRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of NgoRouter.
     *
     * @returns The singleton instance of NgoRouter.
     */
    public static getInstance(): NgoRouter
    {
        if (!NgoRouter.instance)
        {
            NgoRouter.instance = new NgoRouter(NgoControllerImpl.getInstance(), Enforce);
        }

        return NgoRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...NgoMiddlewares.common.fetchAllMiddlewares)
            .get(...NgoMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        this.route("/create")
            .all(...NgoMiddlewares.common.createMiddlewares)
            .post(...NgoMiddlewares.create.createMiddlewares, this.controller.createHandler);

        this.route("/company/:id")
            .all(...NgoMiddlewares.common.parentIdRouteMiddlewares)
            .get(...NgoMiddlewares.fetch.parentIdRouteMiddlewares, this.controller.fetchByCompanyIdHandler);

        this.route("/location/:id")
            .all(...NgoMiddlewares.common.parentIdRouteMiddlewares)
            .get(...NgoMiddlewares.fetch.parentIdRouteMiddlewares, this.controller.fetchByLocationIdHandler);

        this.route("/:id")
            .all(...NgoMiddlewares.common.idRouteMiddlewares)
            .get(...NgoMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...NgoMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...NgoMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
