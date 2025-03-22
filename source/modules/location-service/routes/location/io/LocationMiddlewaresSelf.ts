import { ValidationTargets } from "@common/io/enum/ValidationTargets";
import { supportedHttpMethods } from "@common/middleware/CommonMiddleware";
import { validate } from "@common/middleware/ValidateMiddleware";
import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
import { HttpMethods } from "@utils/http/HttpMethods";
import { NextFunction, Request, Response } from "express";

export const LocationSelfMiddlewares = {
    common: {
        idRouteMiddlewares: [supportedHttpMethods(HttpMethods.GET, HttpMethods.DELETE, HttpMethods.PUT)],
        fetchAllMiddlewares: [supportedHttpMethods(HttpMethods.GET)],
        createMiddlewares: [supportedHttpMethods(HttpMethods.POST)]
    },
    create: {
        createMiddlewares: [(req: Request, res: Response, next: NextFunction): void => validate(LocationDataValidator.validateBulkCreateSelfRequestBody.bind(null, req.body), ValidationTargets.BODY)(req, res, next)]
    }
};
