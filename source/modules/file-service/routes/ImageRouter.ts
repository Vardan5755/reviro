import { InstantiationError } from "@errors/InstantiationError";
import {
    ImageController
} from "@modules/file-service/controllers/ImageController";
import {
    ImageControllerImpl
} from "@modules/file-service/controllers/impl/ImageControllerImpl";
import {
    ImageMiddlewares
} from "@modules/file-service/routes/io/ImageMiddlewares";
import { CustomRouter } from "@utils/router/CustomRouter";

/**
 * Class representing the router for image-related endpoints.
 * Extends the `CustomRouter` to define specific routes.
 */
export class ImageRouter extends CustomRouter
{
    /**
     * The singleton instance of `ImageRouter`.
     * */
    private static instance: ImageRouter;

    /**
     * The imageController instance for handling image-related requests.
     */
    private readonly imageController: ImageController;

    /**
     * Creates an instance of `ImageRouter`.
     * Initializes the router with the provided imageController.
     *
     * @param {ImageController} imageController - The imageController instance to use.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(imageController: ImageController, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ImageRouter.getInstance() instead of new.");
        }

        super();
        this.imageController = imageController;
        this.initializeRoutes();
    }

    /**
     * Returns the singleton instance of ImageRouter.
     *
     * @returns The singleton instance of ImageRouter.
     */
    public static getInstance(): ImageRouter
    {
        if (!ImageRouter.instance)
        {
            ImageRouter.instance = new ImageRouter(ImageControllerImpl.getInstance(), Enforce);
        }

        return ImageRouter.instance;
    }

    /**
     * Initializes the routes for the router.
     * Defines the endpoints and their corresponding handlers.
     * @private
     */
    private initializeRoutes(): void
    {
        this.route("/upload")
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
