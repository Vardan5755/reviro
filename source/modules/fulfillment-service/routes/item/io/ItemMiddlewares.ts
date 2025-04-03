import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import {
    authorize,
    verifyJwtToken
} from "@common/middleware/AuthorizeMiddleware";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    InventoryPermissions,
    ItemPermissions
} from "@modules/auth-service/authorization/authorize/io/Permissions";
import {
    ItemDataValidator
} from "@modules/fulfillment-service/services/item/validator/ItemDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const ItemMiddlewares = {
    common: {
        idRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT),
            verifyJwtToken()
        ],
        fetchAllMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        fetchInventoryMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ],
        fetchInventoryByIdsMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ],
        createMiddlewares: [
            supportedHttpMethods(HttpMethods.POST),
            verifyJwtToken()
        ],
        parentIdRouteMiddlewares: [
            supportedHttpMethods(HttpMethods.GET),
            verifyJwtToken()
        ]
    },
    create: {
        createMiddlewares: [
            authorize(ItemPermissions.CREATE_ITEM),
            (req: Request, res: Response, next: NextFunction): void => validate(ItemDataValidator.validateCreateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)
        ]
    },
    fetch: {
        fetchByIdMiddlewares: [
            authorize(
                ItemPermissions.READ_ITEM,
                ItemPermissions.READ_ITEM_SELF,
                ItemPermissions.READ_ITEM_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ItemDataValidator.validateFetchByIdRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    update: {
        updateByIdMiddlewares: [
            authorize(
                ItemPermissions.UPDATE_ITEM,
                ItemPermissions.UPDATE_ITEM_SELF,
                ItemPermissions.UPDATE_ITEM_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ItemDataValidator.validateUpdateRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next),
            (req: Request, res: Response, next: NextFunction): void => validate(ItemDataValidator.validateUpdateRequestParams.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    delete: {
        deleteByIdMiddlewares: [
            authorize(ItemPermissions.DELETE_ITEM),
            (req: Request, res: Response, next: NextFunction): void => validate(ItemDataValidator.validateDeleteRequestBody.bind(null, req.params), ValidationTargets.PARAMS)(req, res, next)
        ]
    },
    all: {
        fetchAllMiddlewares: [
            authorize(
                ItemPermissions.READ_ITEM,
                ItemPermissions.READ_ITEM_STRICT,
                ItemPermissions.READ_ITEM_SELF
            )
        ],
        fetchInventoryMiddlewares: [
            authorize(
                InventoryPermissions.READ_INVENTORY,
                InventoryPermissions.READ_INVENTORY_STRICT
            )
        ],
        fetchInventoryByIdsMiddlewares: [
            authorize(
                InventoryPermissions.READ_INVENTORY,
                InventoryPermissions.READ_INVENTORY_STRICT
            ),
            (req: Request, res: Response, next: NextFunction): void => validate(ItemDataValidator.validateFetchByIdsRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)

        ]
    }
};
