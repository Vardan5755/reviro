import { InstantiationError } from "@errors/InstantiationError";
import {
    ItemControllerImpl
} from "@modules/fulfillment-service/controllers/item/impl/ItemControllerImpl";
import {
    ItemController
} from "@modules/fulfillment-service/controllers/item/ItemController";
import {
    ItemMiddlewares
} from "@modules/fulfillment-service/routes/item/io/ItemMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for partner-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ItemRouter extends CustomRouter
{
    /**
     * The singleton instance of `ItemRouter`.
     * */
    private static instance: ItemRouter;

    /**
     * The controller instance for handling item-related requests.
     */
    private readonly controller: ItemController;

    /**
     * Creates an instance of `ItemRouter`.
     * Initializes the router with the provided controller.
     *
     * @param {ItemController} controller - The controller instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(controller: ItemController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ItemRouter.getInstance() instead of new.");
        }

        super();
        this.controller = controller;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ItemRouter.
     *
     * @returns The singleton instance of ItemRouter.
     */
    public static getInstance(): ItemRouter
    {
        if (!ItemRouter.instance)
        {
            ItemRouter.instance = new ItemRouter(ItemControllerImpl.getInstance(), Enforce);
        }

        return ItemRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Route to fetch all items.
         */
        this.route("/")
            .all(...ItemMiddlewares.common.fetchAllMiddlewares)
            .get(...ItemMiddlewares.all.fetchAllMiddlewares, this.controller.fetchAllHandler);

        /**
         * Route to fetch inventory items.
         */
        this.route("/inventory")
            .all(...ItemMiddlewares.common.fetchInventoryMiddlewares)
            .get(...ItemMiddlewares.all.fetchInventoryMiddlewares, this.controller.fetchInventoryHandler);

        /**
         * Route to fetch inventory items by item ids.
         */
        this.route("/inventory/ids")
            .all(...ItemMiddlewares.common.fetchInventoryByIdsMiddlewares)
            .post(...ItemMiddlewares.all.fetchInventoryByIdsMiddlewares, this.controller.fetchInventoryByIdsHandler);

        /**
         * Route to create a new item.
         */
        this.route("/create")
            .all(...ItemMiddlewares.common.createMiddlewares)
            .post(...ItemMiddlewares.create.createMiddlewares, this.controller.createHandler);

        /**
         * Route to fetch, update, or delete an item by ID.
         */
        this.route("/:id")
            .all(...ItemMiddlewares.common.idRouteMiddlewares)
            .get(...ItemMiddlewares.fetch.fetchByIdMiddlewares, this.controller.fetchByIdHandler)
            .put(...ItemMiddlewares.update.updateByIdMiddlewares, this.controller.updateHandler)
            .delete(...ItemMiddlewares.delete.deleteByIdMiddlewares, this.controller.deleteHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
