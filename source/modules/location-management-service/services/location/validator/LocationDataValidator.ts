import {
    LocationMetricsDataValidator
} from "@modules/location-management-service/services/metrics/validator/LocationMetricsDataValidator";
import {
    ShippingDataValidator
} from "@modules/payment-management-service/services/shipping/validator/ShippingDataValidator";
import {
    SubscriptionDataValidator
} from "@modules/payment-management-service/services/subscription/validator/SubscriptionDataValidator";
import {
    ReviewDataValidator
} from "@modules/review-management-service/services/validator/ReviewDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating location data using Joi schemas.
 */
export class LocationDataValidator
{
    /**
     * Schema for validating the request body of creating a location.
     */
    private static createRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        image: joi.binary().allow(null).allow(""),
        address: joi.string().max(255).required(),
        slug: joi.string().max(255).required(),
        place_id: joi.string().max(255).required(),
        link: joi.string().max(255).allow(null).allow(""),
        shipping: ShippingDataValidator.createShippingRequestBodySchema,
        subscription: joi.object().keys({
            company_id: joi.string().uuid({
                version: "uuidv4",
                separator: "-"
            }).required(),
            customer_id: joi.string().uuid({
                version: "uuidv4",
                separator: "-"
            }).required(),
            trial_duration: joi.number().allow(null),
            duration: joi.string().required(),
            start_date: joi.number().required(),
            billing_start_date: joi.number().required(),
            licence_fee: joi.string().required(),
            social_contribution_fee: joi.string().allow(null).allow(""),
            licence_billing_cycle: joi.string().required()
        })
    });

    /**
     * Schema for validating the request body of creating a location.
     */
    public static bulkCreateRequestBodySchema: ArraySchema = joi.array().items(LocationDataValidator.createRequestBodySchema);

    /**
     * Schema for validating the request body of deleting a location by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of get  location by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of updating a location.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        image: joi.binary().allow(null).allow(""),
        address: joi.string().max(255),
        slug: joi.string().max(255),
        place_id: joi.string().max(255),
        link: joi.string().max(255),
        stripe_subscription_id: joi.string()
    });

    /**
     * Schema for validating the output of a location.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        image: joi.binary().allow(null).allow(""),
        address: joi.string().max(255).required(),
        slug: joi.string().max(255).required(),
        link: joi.string().max(255).allow(null).allow(""),
        subscription: SubscriptionDataValidator.outputSchema.allow(null),
        reviews: joi.array().items(ReviewDataValidator.outputSchema).allow(null).default([]),
        location_metrics: LocationMetricsDataValidator.outputSchema.allow(null),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a location.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        place_id: joi.string().max(255).allow(null).allow(""),
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        customer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        image: joi.binary().allow(null).allow(""),
        address: joi.string().max(255).allow(null).allow(""),
        slug: joi.string().max(255).allow(null).allow(""),
        link: joi.string().max(255).allow(null).allow(""),
        created_at: joi.number().allow(null).allow(""),
        updated_at: joi.number().allow(null).allow("")
    });

    /**
     * Schema for validating the output of a bulk location.
     */
    private static outputLocationSchema: ObjectSchema = joi.object({
        data: joi.array().items(LocationDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all locations attributes.
     */
    private static outputLocationAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(LocationDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of a bulk location.
     */
    private static outputBulkLocationSchema: ArraySchema = joi.array().items(LocationDataValidator.outputSchema);

    /**
     * Validates the request body for creating a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the request body for creating a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBulkCreateRequestBody(data: {}[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.bulkCreateRequestBodySchema);
    }

    /**
     * Validates the output after delete by id location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.deleteRequestBodySchema);
    }

    /**
     * Validates the input of get location by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateFetchByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.fetchByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.updateRequestBodySchema);
    }

    /**
     * Validates the output of a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputLocationSchema);
    }

    /**
     * Validates the output of list of location attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputLocationAttributesSchema);
    }

    /**
     * Validate bulk output of list of location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputBulkValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputBulkLocationSchema);
    }
}
