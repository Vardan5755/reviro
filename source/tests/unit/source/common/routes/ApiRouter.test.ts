import {ApiRouter} from "@common/routes/ApiRouter";
import {InstantiationError} from "@errors/InstantiationError";
import {CustomRouter} from "@utils/router/CustomRouter";

jest.mock("@modules/user-service/routes/customer/CustomerRouter", () => ({
    CustomerRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/user-service/routes/user/UserRouter", () => ({
    UserRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/user-service/routes/reviewer/ReviewerRouter", () => ({
    ReviewerRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/payment-service/routes/PaymentRouter", () => ({
    PaymentRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/auth-service/routes/AuthBaseRouter", () => ({
    AuthBaseRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/company-service/routes/CompanyBaseRouter", () => ({
    CompanyBaseRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/location-service/routes/LocationBaseRouter", () => ({
    LocationBaseRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/review-service/routes/ReviewRouter", () => ({
    ReviewRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/ngo-service/routes/NgoRouter", () => ({
    NgoRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/auth-service/role-management/routes/RoleManagementRouter", () => ({
    RoleManagementRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@modules/file-service/routes/FileRouter", () => ({
    FileRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));
jest.mock("@utils/router/CustomRouter", () => ({
    CustomRouter: jest.fn().mockImplementation(() => ({
        use: jest.fn()
    }))
}));

jest.mock("@modules/fulfillment-service/routes/partner/PartnerRouter", () => ({
    PartnerRouter: jest.fn().mockImplementation(() => ({
        getInstance: jest.fn().mockReturnValue({})
    }))
}));

jest.mock("@modules/region-service/routes/RegionRouter", () => ({
    RegionRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));

jest.mock("@modules/fulfillment-service/routes/FulfillmentBaseRouter", () => ({
    FulfillmentBaseRouter: {
        getInstance: jest.fn().mockReturnValue({})
    }
}));

describe("ApiRouter", (): void => {
    beforeEach((): void => {
        jest.clearAllMocks();
    });

    it("should throw an error if instantiated directly", (): void => {
        expect((): void => {
            new ApiRouter((): void => {
            });
        }).toThrow(InstantiationError);
    });

    it("should initialize routes in the constructor", (): void => {
        const instance: ApiRouter = ApiRouter.getInstance();

        expect(CustomRouter).toHaveBeenCalledTimes(1);
        expect(instance.use).toHaveBeenCalledWith("/customer", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/user", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/reviewer", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/payment", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/auth", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/company", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/location", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/review", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/ngo", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/file", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/authorization", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/fulfillment", expect.any(Object));
        expect(instance.use).toHaveBeenCalledWith("/region", expect.any(Object));
    });

    it("should create an instance via getInstance method", (): void => {
        const instance: ApiRouter = ApiRouter.getInstance();
        expect(instance).toBeInstanceOf(Object);
    });
});
