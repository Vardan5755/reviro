import {
    PaginationValidator
} from "@utils/pagination/validator/PaginationValidator";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating ngo data using Joi schemas.
 */
export class NgoDataValidator
{
    /**
     * Schema for validating the request body of creating a ngo.
     */
    private static createNgoRequestBodySchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        reviewer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of deleting a ngo by id.
     */
    private static deleteNgoRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of get  ngo by id.
     */
    private static getNgoByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required()
    });

    /**
     * Schema for validating the request body of updating a ngo.
     */
    private static updateNgoRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        location_id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }),
        company_id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        }),
        reviewer_id: joi.string().max(255).uuid({
            version: "uuidv4",
            separator: "-"
        })
    });

    /**
     * Schema for validating the output of a ngo.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        ngo_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        reviewer_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a ngo.
     */
    private static outputAttributesSchema: ObjectSchema = joi.object().keys({
        ngo_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        reviewer_id: joi.string().max(255).allow(null).allow(""),
        company_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        location_id: joi.string().uuid({
            version: "uuidv4",
            separator: "-"
        }).allow(null).allow(""),
        created_at: joi.number().allow(null).allow(""),
        updated_at: joi.number().allow(null).allow("")
    });

    /**
     * Schema for validating the output of a bulk ngo.
     */
    private static outputNgoSchema: ObjectSchema = joi.object({
        data: joi.array().items(NgoDataValidator.outputSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Schema for validating the output of all ngos attributes.
     */
    private static outputNgoAttributesSchema: ObjectSchema = joi.object({
        data: joi.array().items(NgoDataValidator.outputAttributesSchema).required(),
        pages: PaginationValidator.paginationOutputSchema.required()
    });

    /**
     * Validates the request body for creating a ngo.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateNgoRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.createNgoRequestBodySchema);
    }

    /**
     * Validates the output after delete by id ngo.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteNgoRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.deleteNgoRequestBodySchema);
    }

    /**
     * Validates the input of get ngo by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetNgoByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.getNgoByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a ngo.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateNgoRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.updateNgoRequestBodySchema);
    }

    /**
     * Validates the output of a ngo.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of ngo.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.outputNgoSchema);
    }

    /**
     * Validates the output of list of ngo attributes.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputAttributesValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, NgoDataValidator.outputNgoAttributesSchema);
    }
}
