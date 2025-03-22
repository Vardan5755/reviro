import { TemplateMiddlewares } from "@modules/location-service/routes/template/io/TemplateMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { TemplatePermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/enum/ValidationTargets";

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

jest.mock("@modules/location-service/services/template/validator/TemplateDataValidator", () => ({
    TemplateDataValidator: {
        validateFetchByLocationIdRequestParams: jest.fn((): boolean => true),
        validateFetchByLocationIdRequestBody: jest.fn((): boolean => true),
        validateFetchByLocationIdRequestQuery: jest.fn((): boolean => true),
        generatedTemplateOutputValidate: jest.fn((): boolean => true),
        outputValidate: jest.fn((): boolean => true)
    }
}));

describe("TemplateMiddlewares", (): void =>
{
    const req = { params: { id: "123" } } as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void =>
    {
        expect(TemplateMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> =>
    {
        const [
            authMiddleware,
            validationMiddleware,
            validationQueryMiddleware,
            validationBodyMiddleware
        ] = TemplateMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        await validationQueryMiddleware(req, res, next);

        validationBodyMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            TemplatePermissions.READ_TEMPLATE,
            TemplatePermissions.READ_TEMPLATE_STRICT,
            TemplatePermissions.READ_TEMPLATE_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.QUERY
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.BODY
        );
    });
});
