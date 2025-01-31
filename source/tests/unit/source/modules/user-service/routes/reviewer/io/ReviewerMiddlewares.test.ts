import { ReviewerMiddlewares } from "@modules/user-service/routes/reviewer/io/ReviewerMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { ReviewerPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/ValidationTargets";
import {
    ReviewerDataValidator
} from "@modules/user-service/services/reviewer/validator/ReviewerDataValidator";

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

jest.mock("@modules/user-service/services/reviewer/validator/ReviewerDataValidator", () => ({
    ReviewerDataValidator: {
        validateCreateRequestBody: jest.fn(():boolean => true),
        validateFetchByIdRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestParams: jest.fn(():boolean => true),
        validateDeleteRequestBody: jest.fn(():boolean => true),
    }
}));

describe("ReviewerMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(ReviewerMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async ():Promise<void> => {
        const [authMiddleware, validationMiddleware] = ReviewerMiddlewares.create.createMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);
        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(ReviewerPermissions.CREATE_REVIEWER);
        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = ReviewerMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ReviewerPermissions.READ_REVIEWER,
            ReviewerPermissions.READ_REVIEWER_STRICT,
            ReviewerPermissions.READ_REVIEWER_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        ReviewerDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        ReviewerDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [, validationBodyMiddleware, validationParamsMiddleware] = ReviewerMiddlewares.update.updateByIdMiddlewares;

        const req = { body: {}, params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ReviewerPermissions.UPDATE_REVIEWER,
            ReviewerPermissions.UPDATE_REVIEWER_SELF,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.BODY
        );
        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });


    it("should define delete middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = ReviewerMiddlewares.delete.deleteByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ReviewerPermissions.DELETE_REVIEWER,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", ():void => {
        expect(ReviewerMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            ReviewerPermissions.READ_REVIEWER,
            ReviewerPermissions.READ_REVIEWER_STRICT,
            ReviewerPermissions.READ_REVIEWER_SELF
        );
    });
});
