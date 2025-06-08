import {ItemMiddlewares} from "@modules/fulfillment-service/routes/item/io/ItemMiddlewares";
import {authorize, verifyJwtToken} from "@common/middleware/AuthorizeMiddleware";
import {supportedHttpMethods} from "@common/middleware/CommonMiddleware";
import {validate} from "@common/middleware/ValidateMiddleware";
import {InventoryPermissions, ItemPermissions} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {HttpMethods} from "@utils/http/HttpMethods";
import {ValidationTargets} from "@common/io/enum/ValidationTargets";
import {ItemDataValidator} from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";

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

jest.mock("@modules/fulfillment-service/services/item/validator/ItemDataValidator", () => ({
    ItemDataValidator: {
        validateCreateRequestBody: jest.fn((): boolean => true),
        validateFetchByIdRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestBody: jest.fn((): boolean => true),
        validateUpdateRequestParams: jest.fn((): boolean => true),
        validateDeleteRequestBody: jest.fn((): boolean => true)
    }
}));

describe("ItemMiddlewares", (): void => {
    const req = {body: {}, params: {id: "123"}} as any;
    const res = {} as any;
    const next = jest.fn();

    it("should define common middlewares", (): void => {
        expect(ItemMiddlewares.common.idRouteMiddlewares).toHaveLength(2);
        expect(supportedHttpMethods).toHaveBeenCalledWith(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT);
        expect(verifyJwtToken).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = ItemMiddlewares.create.createMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.CREATE_ITEM
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = ItemMiddlewares.common.fetchInventoryMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.CREATE_ITEM
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define create middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = ItemMiddlewares.common.fetchInventoryByIdsMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.CREATE_ITEM
        );

        expect(validate).toHaveBeenCalled();
    });

    it("should define fetch middlewares", async (): Promise<void> => {
        const [
            authMiddleware,
            validationMiddleware
        ] = ItemMiddlewares.fetch.fetchByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.READ_ITEM,
            ItemPermissions.READ_ITEM_STRICT,
            ItemPermissions.READ_ITEM_SELF
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call validateUpdateRequestParams after validateUpdateRequestBody", async (): Promise<void> => {
        const mockValidateUpdateRequestBody = jest.fn();
        const mockValidateUpdateRequestParams = jest.fn();

        ItemDataValidator.validateUpdateRequestBody = mockValidateUpdateRequestBody;
        ItemDataValidator.validateUpdateRequestParams = mockValidateUpdateRequestParams;

        const [
            , validationBodyMiddleware,
            validationParamsMiddleware
        ] = ItemMiddlewares.update.updateByIdMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);
        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.CREATE_ITEM,
        );
        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.READ_ITEM,
            ItemPermissions.READ_ITEM_SELF,
            ItemPermissions.READ_ITEM_STRICT
        );
        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.UPDATE_ITEM,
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
        ] = ItemMiddlewares.delete.deleteByIdMiddlewares;

        await authMiddleware(req, res, next);

        await validationMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.DELETE_ITEM,
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.PARAMS
        );
    });

    it("should call fetchInventoryByIdsMiddlewares", async (): Promise<void> => {
        const mockValidateFetchByIdsRequestBody = jest.fn();

        ItemDataValidator.validateFetchByIdsRequestBody = mockValidateFetchByIdsRequestBody;

        const [
            validationBodyMiddleware,
            validationParamsMiddleware
        ] = ItemMiddlewares.all.fetchInventoryByIdsMiddlewares;

        await validationBodyMiddleware(req, res, next);

        await validationParamsMiddleware(req, res, next);

        expect(authorize).toHaveBeenCalledWith(
            InventoryPermissions.READ_INVENTORY,
            InventoryPermissions.READ_INVENTORY_STRICT
        );

        expect(validate).toHaveBeenCalledWith(
            expect.any(Function),
            ValidationTargets.BODY
        );
    });

    it("should define all middlewares", (): void => {
        expect(ItemMiddlewares.all.fetchAllMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            ItemPermissions.READ_ITEM,
            ItemPermissions.READ_ITEM_STRICT,
            ItemPermissions.READ_ITEM_SELF
        );
    });

    it("should define all middlewares", (): void => {
        expect(ItemMiddlewares.all.fetchInventoryMiddlewares).toHaveLength(1);
        expect(authorize).toHaveBeenCalledWith(
            InventoryPermissions.READ_INVENTORY,
            InventoryPermissions.READ_INVENTORY_STRICT
        );
    });

    it("should define all middlewares", (): void => {
        expect(ItemMiddlewares.all.fetchInventoryByIdsMiddlewares).toHaveLength(2);
        expect(authorize).toHaveBeenCalledWith(
            InventoryPermissions.READ_INVENTORY,
            InventoryPermissions.READ_INVENTORY_STRICT
        );
    });
});
