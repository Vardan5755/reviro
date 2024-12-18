import { ReviewerRouter } from "@modules/user-service/routes/reviewer/ReviewerRouter";
import { ReviewerControllerImpl } from "@modules/user-service/controllers/reviewer/impl/ReviewerControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/user-service/controllers/reviewer/impl/ReviewerControllerImpl", () =>
{
    return {
        ReviewerControllerImpl: {
            getInstance: jest.fn(() => ({
                fetchAllHandler: jest.fn(),
                createHandler: jest.fn(),
                fetchByIdHandler: jest.fn(),
                updateHandler: jest.fn(),
                deleteHandler: jest.fn()
            }))
        }
    };
}
);

describe("ReviewerRouter", (): void =>
{
    let routerInstance: ReviewerRouter;
    let mockController: jest.Mocked<ReviewerControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = ReviewerControllerImpl.getInstance() as jest.Mocked<ReviewerControllerImpl>;
    });

    describe("Singleton Behavior", (): void =>
    {
        it("should create a single instance of CustomerManagementRouter", (): void =>
        {
            routerInstance = ReviewerRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(ReviewerRouter);

            const secondInstance: ReviewerRouter = ReviewerRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): ReviewerRouter => new ReviewerRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = ReviewerRouter.getInstance();
        });

        it("should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");
            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
            expect(routeSpy).toHaveBeenCalledWith("/create");
            expect(routeSpy).toHaveBeenCalledWith("/:id");
        });
    });

    describe("Routes", (): void =>
    {
        let routeMock: jest.Mock;
        let allMock: jest.Mock;
        let getMock: jest.Mock;
        let postMock: jest.Mock;
        let putMock: jest.Mock;
        let deleteMock: jest.Mock;

        beforeEach((): void =>
        {
            allMock = jest.fn().mockReturnThis();
            getMock = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();
            putMock = jest.fn().mockReturnThis();
            deleteMock = jest.fn().mockReturnThis();

            routeMock = jest.fn(() => ({
                all: allMock,
                get: getMock,
                post: postMock,
                put: putMock,
                delete: deleteMock
            }));

            routerInstance = ReviewerRouter.getInstance();
            routerInstance["router"] = { route: routeMock } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should make a call to the route '/' and ensure proper middlewares are set", (): void =>
        {
            expect(routeMock).toHaveBeenCalledWith("/");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
        });

        it("should make a call to the route '/create' with the appropriate middlewares.", (): void =>
        {
            expect(routeMock).toHaveBeenCalledWith("/create");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(postMock).toHaveBeenCalled();
        });

        it("should make a call to the route '/:id' and set the correct middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");
            expect(routeSpy).toHaveBeenCalledWith("/:id");
            expect(allMock).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
            expect(putMock).toHaveBeenCalled();
            expect(deleteMock).toHaveBeenCalled();
        });
    });
});
