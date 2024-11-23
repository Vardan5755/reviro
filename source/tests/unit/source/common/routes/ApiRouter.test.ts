import { ApiRouter } from "@common/routes/ApiRouter";

jest.mock("@utils/router/CustomRouter", () =>
{
    return {
        CustomRouter: class
        {
            use = jest.fn();
        }
    };
});

jest.mock("@modules/user-management-service/routes/customer/CustomerManagementRouter", () => ({
    CustomerManagementRouter: { getInstance: jest.fn().mockReturnValue("CustomerRouterInstance") }
}));

jest.mock("@modules/user-management-service/routes/user/UserManagementRouter", () => ({
    UserManagementRouter: { getInstance: jest.fn().mockReturnValue("UserRouterInstance") }
}));

jest.mock("@modules/payment-management-service/routes/PaymentManagementRouter", () => ({
    PaymentManagementRouter: { getInstance: jest.fn().mockReturnValue("PaymentRouterInstance") }
}));

jest.mock("@modules/authentication-management-service/routes/AuthManagementRouter", () => ({
    AuthManagementRouter: { getInstance: jest.fn().mockReturnValue("AuthRouterInstance") }
}));

jest.mock("@modules/company-management-service/routes/CompanyManagementRouter", () => ({
    CompanyManagementRouter: { getInstance: jest.fn().mockReturnValue("CompanyRouterInstance") }
}));

jest.mock("@modules/location-management-service/routes/LocationManagementRouter", () => ({
    LocationManagementRouter: { getInstance: jest.fn().mockReturnValue("LocationRouterInstance") }
}));

jest.mock("@modules/review-management-service/routes/ReviewManagementRouter", () => ({
    ReviewManagementRouter: { getInstance: jest.fn().mockReturnValue("ReviewRouterInstance") }
}));

jest.mock("@modules/ngo-management-service/routes/NgoManagementRouter", () => ({
    NgoManagementRouter: { getInstance: jest.fn().mockReturnValue("NgoRouterInstance") }
}));

describe("ApiRouter", (): void =>
{
    let apiRouter: ApiRouter;

    beforeEach((): void =>
    {
        apiRouter = new ApiRouter();
    });

    it("should use the CustomerManagementRouter for /customer endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/customer", "CustomerRouterInstance");
    });

    it("should use the UserManagementRouter for /user endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/user", "UserRouterInstance");
    });

    it("should use the PaymentManagementRouter for /payment endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/payment", "PaymentRouterInstance");
    });

    it("should use the AuthManagementRouter for /auth endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/auth", "AuthRouterInstance");
    });

    it("should use the CompanyManagementRouter for /company endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/company", "CompanyRouterInstance");
    });

    it("should use the LocationManagementRouter for /location endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/location", "LocationRouterInstance");
    });

    it("should use the ReviewManagementRouter for /review endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/review", "ReviewRouterInstance");
    });

    it("should use the NgoManagementRouter for /ngo endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/ngo", "NgoRouterInstance");
    });
});
