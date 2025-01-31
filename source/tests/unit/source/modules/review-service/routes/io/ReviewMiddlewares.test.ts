import { ReviewMiddlewares } from "@modules/review-service/routes/io/ReviewMiddlewares";
import { authorize, verifyJwtToken } from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import { ReviewPermissions } from "@modules/auth-service/authorization/authorize/io/Permissions";
import { HttpMethods } from "@utils/http/HttpMethods";
import { ValidationTargets } from "@common/io/ValidationTargets";
import {
    ReviewDataValidator
} from "@modules/review-service/services/validator/ReviewDataValidator";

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

jest.mock("@modules/user-service/services/customer/validator/CustomerDataValidator", () => ({
    CustomerDataValidator: {
        validateFetchByHeroboardIdRequestParams: jest.fn(():boolean => true),
        validateCreateRequestBody: jest.fn(():boolean => true),
        validateFetchByIdRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestBody: jest.fn(():boolean => true),
        validateUpdateRequestParams: jest.fn(():boolean => true),
        validateDeleteRequestBody: jest.fn(():boolean => true),
    }
}));

describe("ReviewMiddlewares", ():void => {
    it("should define common middlewares", ():void  => {
        expect(ReviewMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async ():Promise<void> => {
        const [authMiddleware] = ReviewMiddlewares.create.createMiddlewares;

        const req = { body: {} } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async ():Promise<void>  => {
        const [authMiddleware, validationMiddleware] = ReviewMiddlewares.fetch.fetchByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ReviewPermissions.READ_REVIEW,
            ReviewPermissions.READ_REVIEW_STRICT,
            ReviewPermissions.READ_REVIEW_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });


    it("should define fetchByHeroboardIdMiddlewares middlewares", async ():Promise<void>  => {
        const [authMiddleware] = ReviewMiddlewares.fetch.fetchByHeroboardIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        ReviewDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        ReviewDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [, validationBodyMiddleware, validationParamsMiddleware] = ReviewMiddlewares.update.updateByIdMiddlewares;

        const req = { body: {}, params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ReviewPermissions.UPDATE_REVIEW,
            ReviewPermissions.UPDATE_REVIEW_SELF,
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
        const [authMiddleware, validationMiddleware] = ReviewMiddlewares.delete.deleteByIdMiddlewares;

        const req = { params: { id: "123" } } as any;
        const res = {} as any;
        const next = jest.fn();

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ReviewPermissions.DELETE_REVIEW,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", ():void => {
        expect(ReviewMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            ReviewPermissions.READ_REVIEW,
            ReviewPermissions.READ_REVIEW_STRICT,
            ReviewPermissions.READ_REVIEW_SELF
        );
    });

    it("should define sync middlewares", ():void => {
        expect(ReviewMiddlewares.sync.initiateFetchReviewsMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            ReviewPermissions.SYNC_REVIEWS,
        );
    });
});
