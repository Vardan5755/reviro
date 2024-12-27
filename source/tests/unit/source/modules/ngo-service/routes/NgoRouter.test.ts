import { NgoRouter } from "@modules/ngo-service/routes/NgoRouter";
import { NgoControllerImpl } from "@modules/ngo-service/controllers/impl/NgoControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/ngo-service/controllers/impl/NgoControllerImpl", () =>
{
    return {
        NgoControllerImpl: {
            getInstance: jest.fn(() => ({
                fetchAllHandler: jest.fn(),
                createHandler: jest.fn(),
                fetchByIdHandler: jest.fn(),
                updateHandler: jest.fn(),
                deleteHandler: jest.fn(),
                fetchByLocationIdHandler: jest.fn(),
                fetchByCompanyIdHandler: jest.fn()
            }))
        }
    };
});

describe("NgoRouter", (): void =>
{
    let routerInstance: NgoRouter;
    let mockController: jest.Mocked<NgoControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = NgoControllerImpl.getInstance() as jest.Mocked<NgoControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = NgoRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(NgoRouter);

            const secondInstance: NgoRouter = NgoRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): NgoRouter => new NgoRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = NgoRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
            expect(routeSpy).toHaveBeenCalledWith("/create");
            expect(routeSpy).toHaveBeenCalledWith("/location/:id");
            expect(routeSpy).toHaveBeenCalledWith("/company/:id");
            expect(routeSpy).toHaveBeenCalledWith("/:id");
        });
    });

    describe("Routes", (): void =>
    {
        let route: jest.Mock;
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

            all = jest.fn().mockReturnThis();
            getMock = jest.fn().mockReturnThis();
            postMock = jest.fn().mockReturnThis();
            putMock = jest.fn().mockReturnThis();
            deleteMock = jest.fn().mockReturnThis();

            routerInstance = NgoRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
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

        it("should call route with '/company/:id' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/company/:id");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
        });

        it("should call route with '/location/:id' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/location/:id");
            expect(all).toHaveBeenCalledWith(expect.any(Function), expect.any(Function));
            expect(getMock).toHaveBeenCalled();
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

