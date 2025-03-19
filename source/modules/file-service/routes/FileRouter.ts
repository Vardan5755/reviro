import { InstantiationError } from "@errors/InstantiationError";
import { UploadRouter } from "@modules/file-service/routes/UploadRouter";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for file-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class FileRouter extends CustomRouter
{
    /**
     * The singleton instance of `FileRouter`.
     * */
    private static instance: FileRouter;

    /**
     * Creates an instance of `FileRouter`.
     * Initializes the router with the provided controller.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use FileRouter.getInstance() instead of new.");
        }

        super();
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of FileRouter.
     *
     * @returns The singleton instance of FileRouter.
     */
    public static getInstance(): FileRouter
    {
        if (!FileRouter.instance)
        {
            FileRouter.instance = new FileRouter(Enforce);
        }

        return FileRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        /**
         * Use the `UploadRouter` for handling `/image` endpoint.
         * @param path - The path for the route.
         * @param router - The router instance to use.
         */
        this.use("/upload", UploadRouter.getInstance());
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
