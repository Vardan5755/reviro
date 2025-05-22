import {CustomerSignupRouter} from "@modules/user-service/routes/customer/CustomerSignupRouter";
import {
    CustomerSignupControllerImpl
} from "@modules/user-service/controllers/customer/impl/CustomerSignupControllerImpl";
import {InstantiationError} from "@errors/InstantiationError";

jest.mock("@modules/user-service/controllers/customer/impl/CustomerSignupControllerImpl", () => {
    return {
        CustomerSignupControllerImpl: {
            getInstance: jest.fn(() => ({
                signupHandler: jest.fn(),
            }))
        }
    };
});


describe("CustomerSignupRouter", (): void => {
    let routerInstance: CustomerSignupRouter;
    let mockController: jest.Mocked<CustomerSignupControllerImpl>;

    beforeEach((): void => {
        jest.clearAllMocks();
        mockController = CustomerSignupControllerImpl.getInstance() as jest.Mocked<CustomerSignupControllerImpl>;
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("Constructor", (): void => {
        it("should create a single instance of CustomerRouter", (): void => {
            routerInstance = CustomerSignupRouter.getInstance();
            expect(routerInstance).toBeInstanceOf(CustomerSignupRouter);

            const secondInstance: CustomerSignupRouter = CustomerSignupRouter.getInstance();
            expect(secondInstance).toBe(routerInstance);
        });

        it("should throw InstantiationError if new is used directly", (): void => {
            expect((): CustomerSignupRouter => new CustomerSignupRouter(mockController, (): void => {
            })).toThrow(InstantiationError);
        });
    });

    describe("initializeRoutes", (): void => {
        beforeEach((): void => {
            routerInstance = CustomerSignupRouter.getInstance();
        });

        it("Should define the correct routes and middlewares", (): void => {
            const routeSpy = jest.spyOn(routerInstance["router"], "route");

            routerInstance["initializeRoutes"]();
            expect(routeSpy).toHaveBeenCalledWith("/");
        });
    });

});

