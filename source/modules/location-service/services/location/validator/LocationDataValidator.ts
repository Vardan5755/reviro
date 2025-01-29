import { Constants } from "@common/io/Constants";
import {
    LocationMetricsDataValidator
} from "@modules/location-service/services/metrics/validator/LocationMetricsDataValidator";
import {
    ShippingDataValidator
} from "@modules/payment-service/services/shipping/validator/ShippingDataValidator";
import {
    SubscriptionDataValidator
} from "@modules/payment-service/services/subscription/validator/SubscriptionDataValidator";
import {
    ReviewDataValidator
} from "@modules/review-service/services/validator/ReviewDataValidator";
import {
    PaginationValidator
} from "@utils/pagination/app/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/SetupValidator";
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
        startup_box: joi.boolean(),
        image: joi.string().allow(null).allow(""),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        same_as_billing: joi.boolean(),
        is_heroboard_active: joi.boolean().default(true),
        is_initial_fetch: joi.boolean().default(true),
        shipping: ShippingDataValidator.createShippingWithConditionsRequestBodySchema.required()
    });

    /**
     * Schema for validating the request body of creating a location self.
     */
    private static createSelfRequestBodySchema: ObjectSchema = joi.object().keys({
        startup_box: joi.boolean(),
        image: joi.string().allow(null).allow(""),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        same_as_billing: joi.boolean(),
        is_heroboard_active: joi.boolean().default(true),
        is_initial_fetch: joi.boolean().default(true)
    });

    /**
     * Schema for validating the request body of locations when onboarding a customer.
     *
     * @private
     */
    public static locationOnboardingSchema: ObjectSchema = joi.object().keys({
        startup_box: joi.boolean(),
        image: joi.string().allow(null).allow(""),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        same_as_billing: joi.boolean(),
        is_heroboard_active: joi.boolean().default(true),
        is_initial_fetch: joi.boolean().default(true),
        shipping: ShippingDataValidator.onboardShippingRequestBodySchema
    });

    /**
     * Schema for validating the request body of locations when onboarding a customer.
     *
     * @private
     */
    public static locationSelfOnboardingSchema: ObjectSchema = joi.object().keys({
        startup_box: joi.boolean(),
        image: joi.string().allow(null).allow(""),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        same_as_billing: joi.boolean(),
        is_heroboard_active: joi.boolean().default(true),
        is_initial_fetch: joi.boolean().default(true),
        shipping: ShippingDataValidator.selfOnboardShippingRequestBodySchema.allow(null)
    });

    /**
     * Schema for validating the request body of creating a location.
     */
    public static bulkCreateRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        locations: joi.array().items(LocationDataValidator.createRequestBodySchema).min(1).required(),
        subscription: SubscriptionDataValidator.createSubscriptionRequestBodySchema.required()
    });

    /**
     * Schema for validating the request body of creating a location self.
     */
    public static bulkCreateSelfRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        locations: joi.array().items(LocationDataValidator.createSelfRequestBodySchema).min(1).required()
    });

    /**
     * Schema for validating the request body of deleting a location by id.
     */
    private static deleteRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of get  location by id.
     */
    private static fetchByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request params of get location by id or slug.
     */
    private static fetchByIdOrSlugRequestParamsSchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(Constants.MAX_STRING_LENGTH).required()
    });

    /**
     * Schema for validating the request body of updating a location.
     */
    private static updateRequestBodySchema: ObjectSchema = joi.object().keys({
        startup_box: joi.boolean(),
        image: joi.string().allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH),
        is_heroboard_active: joi.boolean().allow(null),
        is_initial_fetch: joi.boolean().allow(null),
        shipping: ShippingDataValidator.updateShippingRequestBodySchema.allow(null),
        subscription: SubscriptionDataValidator.updateSubscriptionRequestBodySchema.allow(null),
        stripe_subscription_id: joi.string().allow(null).allow("")
    });

    /**
     * Schema for validating the output of a location.
     */
    public static outputSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        image: joi.string().allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).required(),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        shipping: ShippingDataValidator.outputSchema.allow(null),
        subscription: SubscriptionDataValidator.outputSchema.allow(null),
        is_heroboard_active: joi.boolean().allow(null),
        is_initial_fetch: joi.boolean().required(),
        reviews: joi.array().items(ReviewDataValidator.outputSchema).default([]),
        location_metrics: LocationMetricsDataValidator.outputSchema.allow(null),
        stripe_subscription_id: joi.string().allow(null).allow(""),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a location.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        location_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        company_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null).allow(""),
        licence_fee: joi.number().allow(null).allow(""),
        currency: joi.string().allow(null).allow(""),
        place_id: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        image: joi.string().allow(null).allow(""),
        address: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        slug: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        heroboard_name: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        link: joi.string().max(Constants.MAX_STRING_LENGTH).allow(null).allow(""),
        stripe_subscription_id: joi.string().allow(null).allow(""),
        is_heroboard_active: joi.boolean().allow(null),
        is_initial_fetch: joi.boolean().allow(null),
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
        return setupValidator(data, LocationDataValidator.locationOnboardingSchema);
    }

    /**
     * Validates the request body for creating a location.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBulkCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.bulkCreateRequestBodySchema);
    }

    /**
     * Validates the request body for bulk creating a location self.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBulkCreateSelfRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.bulkCreateSelfRequestBodySchema);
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
    public static validateFetchByIdRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.fetchByIdOrSlugRequestParamsSchema);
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
     * Validates the request body for get a location by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateUpdateRequestParams(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.fetchByIdRequestBodySchema);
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
    public static outputArrayValidate(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputLocationSchema);
    }

    /**
     * Validates the output of list of location attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputLocationAttributesSchema);
    }

    /**
     * Validates the output of list of location attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, LocationDataValidator.outputAttributesSchema);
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
