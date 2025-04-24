import {RedirectMiddlewares} from "@modules/public-access/routes/io/RedirectMiddlewares";
import {validate} from "@common/middleware/ValidateMiddleware";

jest.mock("@common/middleware/AuthorizeMiddleware", () => ({
    authorize: jest.fn(() => jest.fn()),
    verifyJwtToken: jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/CommonMiddleware", () => ({
    supportedHttpMethods: jest.fn(() => jest.fn())
}));

jest.mock("@common/middleware/ValidateMiddleware", () => ({
    validate: jest.fn(() => jest.fn())
}));

jest.mock("@modules/public-access/services/validator/RedirectDataValidator", () => ({
    RedirectDataValidator: {
        redirectQrAttributesValidate: jest.fn((): boolean => true),
    }
}));

describe("RedirectMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define create middlewares", async (): Promise<void> => {
        const [
            validateMiddleware,
        ] = RedirectMiddlewares.redirect.redirectMiddlewares;

        await validateMiddleware(req, res, next);

        expect(validate).toHaveBeenCalled();
    });
});
