import { JobStarter } from "@common/io/JobStarter";
import { ServiceManager } from "@config/ServiceManager";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewServiceImpl
} from "@modules/review-service/services/impl/ReviewServiceImpl";
import dotenv from "dotenv";

dotenv.config();

/**
 * JobStarterManager is a singleton class responsible for managing the jobs application wise
 * It provides methods to connect to and gracefully stop the jobs.
 */
export class JobStarterManager extends ServiceManager
{
    /**
     * Singleton instance of the JobStarterManager class.
     *
     * @private
     */
    private static instance: JobStarterManager;

    /**
     * The jobs to be started.
     *
     * @private
     */
    private readonly jobs: JobStarter[] = [ReviewServiceImpl.getInstance()];

    /**
     * Constructs a new JobStarterManager instance.
     * Initializes the JobStarterManager with the provided configuration.
     * @param enforce - A function to enforce the Singleton pattern.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use JobStarterManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the JobStarterManager class.
     * @returns The single instance of the JobStarterManager class.
     */
    public static getInstance(): JobStarterManager
    {
        if (!JobStarterManager.instance)
        {
            JobStarterManager.instance = new JobStarterManager(Enforce);
        }

        return JobStarterManager.instance;
    }

    /**
     * Connects to the JobStarterManager server using the configuration from the Config class.
     * Logs the connection status and handles reconnection on errors.
     * @throws Will throw an error if the connection fails.
     */
    public async connect(): Promise<void>
    {
        await Promise.all(this.jobs.map(async (job: JobStarter): Promise<void> => job.start()));
    }

    /**
     * Gracefully stops the AxiosInstance client by closing the connection.
     * Logs the disconnection status.
     */
    public async gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }
}

/**
 * Enforces the Singleton pattern.
 * @constructor
 */
function Enforce(): void
{
}
