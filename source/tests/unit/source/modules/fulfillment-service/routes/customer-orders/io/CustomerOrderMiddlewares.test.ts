import {CustomerOrderMiddlewares} from "@modules/fulfillment-service/routes/customer-order/io/CustomerOrderMiddlewares";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {CustomerOrderPermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {HttpMethods} from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {
    CustomerOrderDataValidator
} from "@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator";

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

jest.mock("@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator", () => ({
    CustomerOrderDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("CustomerOrderMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(CustomerOrderMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerOrderMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.CREATE_CUSTOMER_ORDER
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerOrderMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.READ_CUSTOMER_ORDER,
            CustomerOrderPermissions.READ_CUSTOMER_ORDER_STRICT,
            CustomerOrderPermissions.READ_CUSTOMER_ORDER_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        CustomerOrderDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        CustomerOrderDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = CustomerOrderMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER,
            CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_SELF,
            CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_STRICT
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

    it("should call assignBatchesMiddlewares after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        CustomerOrderDataValidator.validateAssignBatchesRequestBody = mockValidateUpdateRequestBody;
        CustomerOrderDataValidator.validateAssignBatchesRequestParams = mockValidateUpdateRequestParams;

        const [,
            validationBodyMiddleware,
            validationParamsMiddleware
        ] = CustomerOrderMiddlewares.create.assignBatchesMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.ASSIGN_CUSTOMER_ORDER,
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

    it("should call bulkUpdateMiddlewares after validateUpdateRequestBody", async (): Promise<void> => {
        const mockvalidateBulkUpdateStatusRequestBody = jest.fn();

        CustomerOrderDataValidator.validateBulkUpdateStatusRequestBody = mockvalidateBulkUpdateStatusRequestBody;

        const [
            validationBodyMiddleware,
            validationParamsMiddleware
        ] = CustomerOrderMiddlewares.update.bulkUpdateMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER,
            CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_SELF,
            CustomerOrderPermissions.UPDATE_CUSTOMER_ORDER_STRICT
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.BODY
        );
    });

    it("should define delete middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = CustomerOrderMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.DELETE_CUSTOMER_ORDER,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should define all middlewares", (): void => {
        expect(CustomerOrderMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            CustomerOrderPermissions.READ_CUSTOMER_ORDER,
            CustomerOrderPermissions.READ_CUSTOMER_ORDER_STRICT,
            CustomerOrderPermissions.READ_CUSTOMER_ORDER_SELF
        );
    });
});
