import { InstantiationError } from "@errors/InstantiationError";
import {
    ReviewControllerImpl
} from "@modules/review-service/controllers/impl/ReviewControllerImpl";
import { ReviewRouter } from "@modules/review-service/routes/ReviewRouter";

jest.mock("@modules/review-service/controllers/impl/ReviewControllerImpl", () =>
{
    return {
        ReviewControllerImpl: {
            getInstance: jest.fn(() => ({
                fetchAllHandler: jest.fn(),
                createHandler: jest.fn(),
                fetchByIdHandler: jest.fn(),
                updateHandler: jest.fn(),
                deleteHandler: jest.fn(),
                syncPlaceDetailsHandler: jest.fn(),
                fetchByHeroboardIdHandler: jest.fn()
            }))
        }
    };
});

describe("ReviewRouter", (): void =>
{
    let routerInstance: ReviewRouter;
    let mockController: jest.Mocked<ReviewControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = ReviewControllerImpl.getInstance() as jest.Mocked<ReviewControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = ReviewRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(ReviewRouter);

            const secondInstance: ReviewRouter = ReviewRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): ReviewRouter => new ReviewRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = ReviewRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
            expect(routeSpy).toHaveBeenCalledWith("/create");
            expect(routeSpy).toHaveBeenCalledWith("/:id");
            expect(routeSpy).toHaveBeenCalledWith("/heroboard");
            expect(routeSpy).toHaveBeenCalledWith("/places/sync");
        });
    });

    describe("Routes", (): void =>
    {
        let route: jest.Mock;
        let use: jest.Mock;
        let all: jest.Mock;
        let getMock: jest.Mock;
        let postMock: jest.Mock;
        let putMock: jest.Mock;
        let deleteMock: jest.Mock;

        beforeEach((): void =>
        {
            route = jest.fn(() => ({
                all: all,
                get: getMock,
                post: postMock,
                put: putMock,
                delete: deleteMock
            }));

            use = jest.fn();

            all = jest.fn().mockReturnThis();
            getMock = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();
            putMock = jest.fn().mockReturnThis();
            deleteMock = jest.fn().mockReturnThis();

            routerInstance = ReviewRouter.getInstance();
            routerInstance["router"] = { route, use } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
        });

        it("should call route with '/create' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/create");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });

        it("should call route with '/heroboard' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/heroboard");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
        });

        it("should call route with '/places/sync' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/places/sync");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });

        it("should call route with '/:id' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/:id");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
            expect(putMock).toHaveBeenCalled();
            expect(deleteMock).toHaveBeenCalled();
        });
    });
});

