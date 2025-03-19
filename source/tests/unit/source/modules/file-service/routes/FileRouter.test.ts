import { FileRouter } from "@modules/file-service/routes/FileRouter";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/file-service/routes/UploadRouter", () => ({
    UploadRouter: {
        getInstance: jest.fn().mockReturnValue({
            getRouter: jest.fn((): any => jest.requireMock("express").__mockRouterInstance)
        })
    }
}));

jest.mock("express", () =>
{
    const mockRouterInstance = {
        route: jest.fn(() => ({
            all: jest.fn(),
            post: jest.fn()
        })),
        post: jest.fn(),
        use: jest.fn()
    };

    return {
        Router: jest.fn(() => mockRouterInstance),
        __mockRouterInstance: mockRouterInstance
    };
});

describe("FileRouter", (): void =>
{
    beforeEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw an InstantiationError if instantiated directly", (): void =>
    {
        expect((): FileRouter => new FileRouter((): void =>
        {
        })).toThrow(InstantiationError);
        expect((): FileRouter => new FileRouter((): void =>
        {
        })).toThrow(
            "Error: Instantiation failed: Use FileRouter.getInstance() instead of new."
        );
    });

    it("should initialize routes correctly", (): void =>
    {
        const fileRouterInstance: FileRouter = FileRouter.getInstance();
        fileRouterInstance.getRouter();

        const { __mockRouterInstance } = jest.requireMock("express");

        expect(__mockRouterInstance.use).toHaveBeenCalledWith("/upload", expect.any(Object));
    });

    it("should create and return a singleton instance using getInstance", (): void =>
    {
        const instance1: FileRouter = FileRouter.getInstance();
        const instance2: FileRouter = FileRouter.getInstance();

        expect(instance1).toBe(instance2);
        expect(instance1.getRouter).toBeDefined();
    });
});

