import { TemplateRouter } from "@modules/location-service/routes/template/TemplateRouter";
import { TemplateControllerImpl } from "@modules/location-service/controllers/template/impl/TemplateControllerImpl";
import { InstantiationError } from "@errors/InstantiationError";

jest.mock("@modules/location-service/controllers/template/impl/TemplateControllerImpl", () =>
{
    return {
        TemplateControllerImpl: {
            getInstance: jest.fn(() => ({
                fetchByLocationId: jest.fn()
            }))
        }
    };
});

describe("TemplateRouter", (): void =>
{
    let routerInstance: TemplateRouter;
    let mockController: jest.Mocked<TemplateControllerImpl>;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        mockController = TemplateControllerImpl.getInstance() as jest.Mocked<TemplateControllerImpl>;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void =>
    {
        it("should create a single instance of CustomerRouter", (): void =>
        {
            routerInstance = TemplateRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(TemplateRouter);

            const secondInstance: TemplateRouter = TemplateRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void =>
        {
            expect((): TemplateRouter => new TemplateRouter(mockController, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void =>
    {
        beforeEach((): void =>
        {
            routerInstance = TemplateRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void =>
        {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/:location_id");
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

            routerInstance = TemplateRouter.getInstance();
            routerInstance["router"] = { route: route } as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with '/' and set the correct middlewares", (): void =>
        {
            expect(route).toHaveBeenCalledWith("/:location_id");
            expect(all).toHaveBeenCalled();
            expect(getMock).toHaveBeenCalled();
        });
    });
});

