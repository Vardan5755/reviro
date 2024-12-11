import { ApiRouter } from "@common/routes/ApiRouter";

jest.mock("@utils/router/CustomRouter", () =>
{
    return {
        CustomRouter: class
        {
            use = jest.fn();
            route = jest.fn();
        }
    };
});

jest.mock("@modules/user-service/routes/customer/CustomerRouter", () => ({
    CustomerRouter: { getInstance: jest.fn().mockReturnValue("CustomerRouterInstance") }
}));

jest.mock("@modules/user-service/routes/user/UserRouter", () => ({
    UserRouter: { getInstance: jest.fn().mockReturnValue("UserRouterInstance") }
}));

jest.mock("@modules/payment-service/routes/PaymentRouter", () => ({
    PaymentRouter: { getInstance: jest.fn().mockReturnValue("PaymentRouterInstance") }
}));

jest.mock("@modules/auth-service/routes/AuthBaseRouter", () => ({
    AuthBaseRouter: { getInstance: jest.fn().mockReturnValue("AuthRouterInstance") }
}));

jest.mock("@modules/company-service/routes/CompanyBaseRouter", () => ({
    CompanyBaseRouter: { getInstance: jest.fn().mockReturnValue("CompanyRouterInstance") }
}));

jest.mock("@modules/location-service/routes/LocationBaseRouter", () => ({
    LocationBaseRouter: { getInstance: jest.fn().mockReturnValue("LocationRouterInstance") }
}));

jest.mock("@modules/review-service/routes/ReviewRouter", () => ({
    ReviewRouter: { getInstance: jest.fn().mockReturnValue("ReviewRouterInstance") }
}));

jest.mock("@modules/ngo-service/routes/NgoRouter", () => ({
    NgoRouter: { getInstance: jest.fn().mockReturnValue("NgoRouterInstance") }
}));

describe.skip("ApiRouter", (): void =>
{
    let apiRouter: ApiRouter;

    beforeAll((): void =>
    {
        apiRouter = ApiRouter.getInstance();
    });

    it("should use the CustomerRouter for /customer endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/customer", "CustomerRouterInstance");
    });

    it("should use the UserRouter for /user endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/user", "UserRouterInstance");
    });

    it("should use the PaymentRouter for /payment endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/payment", "PaymentRouterInstance");
    });

    it("should use the AuthBaseRouter for /auth endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/auth", "AuthRouterInstance");
    });

    it("should use the CompanyBaseRouter for /company endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/company", "CompanyRouterInstance");
    });

    it("should use the LocationBaseRouter for /location endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/location", "LocationRouterInstance");
    });

    it("should use the ReviewRouter for /review endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/review", "ReviewRouterInstance");
    });

    it("should use the NgoRouter for /ngo endpoint", (): void =>
    {
        expect(apiRouter.use).toHaveBeenCalledWith("/ngo", "NgoRouterInstance");
    });
});
