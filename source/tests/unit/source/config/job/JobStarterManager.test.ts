import { JobStarterManager } from "@config/job/JobStarterManager";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/review-service/services/impl/ReviewServiceImpl");

describe("JobStarterManager", (): void =>
{
    let startMock: jest.Mock;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        startMock = jest.fn().mockResolvedValue(undefined);

        (ReviewServiceImpl.getInstance as jest.Mock).mockReturnValue({
            start: startMock
        });
    });

    it("should call start on all jobs when connect is called", async (): Promise<void> =>
    {
        const instance: JobStarterManager = JobStarterManager.getInstance();
        await instance.connect();

        expect(startMock).toHaveBeenCalledTimes(1);
    });

    it("should enforce singleton pattern", (): void =>
    {
        const instance1: JobStarterManager = JobStarterManager.getInstance();
        const instance2: JobStarterManager = JobStarterManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should throw an error if instantiated directly", (): void =>
    {
        expect((): JobStarterManager => new JobStarterManager((): void =>
        {})).toThrow(InstantiationError);
    });

    it("should resolve gracefully when gracefulStop is called", async (): Promise<void> =>
    {
        const instance: JobStarterManager = JobStarterManager.getInstance();
        await expect(instance.gracefulStop()).resolves.toBeUndefined();
    });
});
