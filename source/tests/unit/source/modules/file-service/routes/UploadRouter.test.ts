import { UploadRouter } from "@modules/file-service/routes/UploadRouter";
import { InstantiationError } from "@errors/InstantiationError";
import { FileControllerImpl } from "@modules/file-service/controllers/impl/FileControllerImpl";

jest.mock("@modules/file-service/controllers/impl/FileControllerImpl", () =>
{
    return {
        FileControllerImpl: {
            getInstance: jest.fn(() => ({
                uploadHandler: jest.fn()
            }))
        }
    };
});

describe("UploadRouter", (): void =>
{
    let routerInstance: UploadRouter;
    let mockController: jest.Mocked<FileControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = FileControllerImpl.getInstance() as jest.Mocked<FileControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = UploadRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(UploadRouter);

            const secondInstance: UploadRouter = UploadRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): UploadRouter => new UploadRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = UploadRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
        });
    });

    describe("Routes", (): void =>
    {
        let route: jest.Mock;
        let all: jest.Mock;
        let postMock: jest.Mock;

        beforeEach((): void =>
        {
            route = jest.fn(() => ({
                all: all,
                post: postMock
            }));

            all = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();

            routerInstance = UploadRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });
    });
});

