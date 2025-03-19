import { InstantiationError } from "@errors/InstantiationError";
import { FileController } from "@modules/file-service/controllers/FileController";
import { FileControllerImpl } from "@modules/file-service/controllers/impl/FileControllerImpl";
import { ImageMiddlewares } from "@modules/file-service/routes/io/ImageMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for image-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class UploadRouter extends CustomRouter
{
    /**
     * The singleton instance of `UploadRouter`.
     * */
    private static instance: UploadRouter;

    /**
     * The imageController instance for handling image-related requests.
     */
    private readonly imageController: FileController;

    /**
     * Creates an instance of `UploadRouter`.
     * Initializes the router with the provided imageController.
     *
     * @param {FileController} imageController - The imageController instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(imageController: FileController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use UploadRouter.getInstance() instead of new.");
        }

        super();
        this.imageController = imageController;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of UploadRouter.
     *
     * @returns The singleton instance of UploadRouter.
     */
    public static getInstance(): UploadRouter
    {
        if (!UploadRouter.instance)
        {
            UploadRouter.instance = new UploadRouter(FileControllerImpl.getInstance(), Enforce);
        }

        return UploadRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/")
            .all(...ImageMiddlewares.common.uploadMiddlewares)
            .post(...ImageMiddlewares.create.uploadMiddlewares, this.imageController.uploadHandler);
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
