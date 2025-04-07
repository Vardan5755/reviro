import Batch from "@config/db/models/Batch";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { IQrRedirect } from "@modules/public-access/services/io/IRedirect";
import {
    RedirectService
} from "@modules/public-access/services/RedirectService";
import process from "node:process";

/**
 * Service class for managing redirects.
 */
export class RedirectServiceImpl implements RedirectService
{
    /**
     * The singleton instance of RedirectService.
     * @private
     */
    private static instance: RedirectServiceImpl;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use RedirectService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of RedirectService.
     *
     * @returns The singleton instance of RedirectService.
     */
    public static getInstance(): RedirectService
    {
        if (!RedirectServiceImpl.instance)
        {
            RedirectServiceImpl.instance = new RedirectServiceImpl(Enforce);
        }

        return RedirectServiceImpl.instance;
    }

    /**
     * Resolves the redirect for a given QR code.
     *
     * @param body - The request body containing the QR code information.
     * @throws ServerError if the batch is not found or the redirect URL is missing.
     */
    public async resolveRedirect(body: IQrRedirect): Promise<string>
    {
        const { item_slug, batch_number } = body;

        const qrUrl: string = `${process.env.APP_HOST}/${item_slug}/${batch_number}`;
        const batch: Batch = await Batch.findOne({
            where: { qr_code_url: qrUrl },
            attributes: ["redirect_url"]
        });

        if (!batch || !batch.redirect_url)
        {
            throw new ServerError(ServerError.INTERNAL, `Batch not found for qr code url ${qrUrl}`);
        }

        return batch.redirect_url;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
