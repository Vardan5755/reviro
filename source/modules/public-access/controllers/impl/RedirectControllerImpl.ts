import { InstantiationError } from "@errors/InstantiationError";
import {
    RedirectController
} from "@modules/public-access/controllers/RedirectController";
import {
    RedirectServiceImpl
} from "@modules/public-access/services/impl/RedirectServiceImpl";
import {
    RedirectService
} from "@modules/public-access/services/RedirectService";
import { createLogger } from "@utils/logger/Log";
import { NextFunction, Request, Response } from "express";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling redirect-order-related operations.
 */
export class RedirectControllerImpl implements RedirectController
{
    /**
     * The singleton instance of `RedirectController`.
     * @private
     */
    private static instance: RedirectController;

    /**
     * The RedirectService instance.
     * @private
     */
    private service: RedirectService;

    /**
     * Constructs a new RedirectController instance.
     *
     * @param service - The RedirectService instance to use for redirect operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: RedirectService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RedirectControllerImpl.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of RedirectController.
     *
     * @returns The singleton instance of RedirectController.
     */
    public static getInstance(): RedirectController
    {
        if (!RedirectControllerImpl.instance)
        {
            RedirectControllerImpl.instance = new RedirectControllerImpl(RedirectServiceImpl.getInstance(), Enforce);
        }

        return RedirectControllerImpl.instance;
    }

    /**
     * Handles the creation of a new redirect-order.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public redirectHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        try
        {
            const redirect_url: string = await this.service.resolveRedirect(req.params);
            res.redirect(redirect_url);
        }
        catch (error)
        {
            logger.error(`Failed to redirect user with error: ${error.message}`);
            next(error);

            return;
        }
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
