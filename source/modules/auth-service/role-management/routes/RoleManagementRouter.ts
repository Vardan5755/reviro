import { InstantiationError } from "@errors/InstantiationError";
import {
    RoleRouter
} from "@modules/auth-service/role-management/routes/roles/RoleRouter";
import { CustomRouter } from "@utils/router/CustomRouter";
import { PermissionRouter } from "@modules/auth-service/role-management/routes/permission/PermissionRouter";
import { GroupRouter } from "@modules/auth-service/role-management/routes/groups/GroupRouter";

/**
 * Class representing the router for role management related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class RoleManagementRouter extends CustomRouter
{
    /**
     * The singleton instance of `RoleManagementRouter`.
     */
    private static instance: RoleManagementRouter;

    /**
     * Creates an instance of `RoleManagementRouter`.
     * Initializes the router
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RoleManagementRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of RoleManagementRouter.
     *
     * @returns The singleton instance of RoleManagementRouter.
     */
    public static getInstance(): RoleManagementRouter
    {
        if (!RoleManagementRouter.instance)
        {
            RoleManagementRouter.instance = new RoleManagementRouter(Enforce);
        }

        return RoleManagementRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `RoleManagementRouter` for handling `/file` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/group", GroupRouter.getInstance());

        /**
         * Use the `RoleManagementRouter` for handling `/file` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/role", RoleRouter.getInstance());

        /**
         * Use the `RoleManagementRouter` for handling `/file` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/permission", PermissionRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
