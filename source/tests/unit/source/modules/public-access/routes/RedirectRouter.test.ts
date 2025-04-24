import {RedirectRouter} from "@modules/public-access/routes/RedirectRouter";
import {RedirectControllerImpl} from "@modules/public-access/controllers/impl/RedirectControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";

jest.mock("@modules/public-access/controllers/impl/RedirectControllerImpl", () => {
    return {
        RedirectControllerImpl: {
            getInstance: jest.fn(() => ({
                redirectHandler: jest.fn(),
            }))
        }
    };
});

describe("RedirectRouter", (): void => {
    let routerInstance: RedirectRouter;
    let mockController: jest.Mocked<RedirectControllerImpl>;

    beforeEach((): void => {
        jest.clearAllMocks();
        mockController = RedirectControllerImpl.getInstance() as jest.Mocked<RedirectControllerImpl>;
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void => {
        it("should create a single instance of CustomerRouter", (): void => {
            routerInstance = RedirectRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(RedirectRouter);

            const secondInstance: RedirectRouter = RedirectRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void => {
            expect((): RedirectRouter => new RedirectRouter(mockController, (): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void => {
        beforeEach((): void => {
            routerInstance = RedirectRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void => {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/:item_slug([a-zA-Z0-9-_]+)/:batch_number(\\d+)");
        });
    });

    describe("Routes", (): void => {
        let route: jest.Mock;
        let getMock: jest.Mock;

        beforeEach((): void => {
            route = jest.fn(() => ({
                get: getMock,
            }));

            getMock = jest.fn().mockReturnThis();

            routerInstance = RedirectRouter.getInstance();
            routerInstance["router"] = {route: route} as any;
            routerInstance["initializeRoutes"]();
        });

        it("should call route with \"/:item_slug([a-zA-Z0-9-_]+)/:batch_number(\\\\d+)\" and set the correct middlewares", (): void => {
            expect(route).toHaveBeenCalledWith("/:item_slug([a-zA-Z0-9-_]+)/:batch_number(\\d+)");
            expect(getMock).toHaveBeenCalled();
        });
    });
});

