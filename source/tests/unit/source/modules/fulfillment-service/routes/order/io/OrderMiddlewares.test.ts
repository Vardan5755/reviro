import {OrderMiddlewares} from "@modules/fulfillment-service/routes/order/io/OrderMiddlewares";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {OrderPermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {HttpMethods} from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {OrderDataValidator} from "@modules/fulfillment-service/services/order/validator/OrderDataValidator";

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

jest.mock("@modules/fulfillment-service/services/order/validator/OrderDataValidator", () => ({
    OrderDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("OrderMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(OrderMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should call validateSendOrderFilesRequestBody after validateByIdRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        OrderDataValidator.validateByIdRequestBody = mockValidateUpdateRequestBody;
        OrderDataValidator.validateSendOrderFilesRequestBody = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = OrderMiddlewares.create.emailMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.SEND_ORDER_FILES_EMAIL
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

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = OrderMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.CREATE_ORDER,
            OrderPermissions.CREATE_ORDER_STRICT
        );
        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.SEND_ORDER_FILES_EMAIL
        );
        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.READ_ORDER,
            OrderPermissions.READ_ORDER_SELF,
            OrderPermissions.READ_ORDER_STRICT,
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = OrderMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.READ_ORDER,
            OrderPermissions.READ_ORDER_SELF,
            OrderPermissions.READ_ORDER_STRICT
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        OrderDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        OrderDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = OrderMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.UPDATE_ORDER,
            OrderPermissions.UPDATE_ORDER_SELF,
            OrderPermissions.UPDATE_ORDER_STRICT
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

    it("should define delete middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = OrderMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.DELETE_ORDER,
            OrderPermissions.DELETE_ORDER_STRICT
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void => {
        expect(OrderMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            OrderPermissions.READ_ORDER,
            OrderPermissions.READ_ORDER_SELF,
            OrderPermissions.READ_ORDER_STRICT
        );
    });
});
