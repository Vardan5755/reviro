import { ImageRouter } from "@modules/file-service/routes/ImageRouter";
import { InstantiationError } from "@errors/InstantiationError";
import {
    ImageControllerImpl
} from "@modules/file-service/controllers/impl/ImageControllerImpl";

jest.mock("@modules/file-service/controllers/impl/ImageControllerImpl", () => {
    return {
        ImageControllerImpl: {
            getInstance: jest.fn(() => ({
                uploadHandler: jest.fn(),
            }))
        }
    };
});

describe("ImageRouter", (): void =>
{
    let routerInstance: ImageRouter;
    let mockController: jest.Mocked<ImageControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = ImageControllerImpl.getInstance() as jest.Mocked<ImageControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = ImageRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(ImageRouter);

            const secondInstance: ImageRouter = ImageRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): ImageRouter => new ImageRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = ImageRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/upload");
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
                post: postMock,
            }));

            all = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();

            routerInstance = ImageRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/upload");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });
    });
});

