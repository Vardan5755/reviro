import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating contract data using joi schemas.
 */
export class ContractDataValidator
{
    /**
     * Schema for validating the request body of creating a contract.
     *
     * @private
     */
    private static createRequestBodySchema: ObjectSchema = joi.object({
        email: joi.string().required(),
        redirect_url: joi.string().required(),
        company_name: joi.string().allow(null, ""),
        logo_url: joi.string().allow(null, ""),
        mobile: joi.string().allow(null, ""),
        customer_company: joi.string().allow(null, ""),
        customer_address: joi.string().allow(null, ""),
        customer_zip: joi.string().allow(null, ""),
        customer_city: joi.string().allow(null, ""),
        customer_country: joi.string().allow(null, ""),
        customer_name: joi.string().allow(null, ""),
        customer_vat: joi.string().allow(null, ""),
        start_date: joi.string().allow(null, ""),
        amount: joi.number().allow(null),
        period: joi.string().allow(null, ""),
        duration: joi.number().allow(null),
        licence_billing_cycle: joi.string().allow(null),
        licence_fee: joi.number().allow(null),
        social_contribution_fee: joi.number().allow(null),
        location_count: joi.number().allow(null),
        one_off_price: joi.number().allow(null)
    });

    /**
     * Schema for validating the request body of creating a contract.
     *
     * @private
     */
    private static createResponseBodySchema: ObjectSchema = joi.object({
        status: joi.string().required(),
        data: joi.object({
            contract: joi.object({
                id: joi.string().required(),
                status: joi.string().required(),
                title: joi.string().allow(null, ""),
                metadata: joi.string().allow(null, ""),
                source: joi.string().allow(null, ""),
                test: joi.string().allow(null, ""),
                signers: joi.array().items(
                    joi.object({
                        id: joi.string().required(),
                        name: joi.string().required(),
                        email: joi.string().email().required(),
                        mobile: joi.string().allow(null, ""),
                        company_name: joi.string().allow(null, ""),
                        redirect_url: joi.string().allow(null, ""),
                        sign_page_url: joi.string().uri().required()
                    })
                ).allow(null)
            }).allow(null)
        }).allow(null)
    });

    /**
     * Schema for validating the request body of getting a contract by id.
     *
     * @private
     */
    private static getByIdRequestBodySchema: ObjectSchema = joi.object({
        id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required()
    });

    /**
     * Schema for validating the request body of getting a contract by email.
     *
     * @private
     */
    private static getByEmailRequestBodySchema: ObjectSchema = joi.object({
        email: joi.string().email().required()
    });

    /**
     * Schema for validating the output of creating a contract.
     * @private
     */
    private static outputSchema: ObjectSchema = joi.object({
        contract_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        id: joi.string().required(),
        name: joi.string().required(),
        email: joi.string().email().required(),
        mobile: joi.string().allow(null, ""),
        locale: joi.string().allow(null, ""),
        company_name: joi.string().allow(null, ""),
        redirect_url: joi.string().allow(null, ""),
        sign_page_url: joi.string().required(),
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the attributes of the output of creating a contract.
     * @private
     */
    private static outputAttributesSchema: ObjectSchema = joi.object({
        contract_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(null, ""),
        id: joi.string().allow(null, ""),
        name: joi.string().allow(null, ""),
        email: joi.string().email().allow(null, ""),
        mobile: joi.string().allow(null, ""),
        company_name: joi.string().allow(null, ""),
        redirect_url: joi.string().allow(null, ""),
        sign_page_url: joi.string().allow(null, ""),
        created_at: joi.number().allow(null, ""),
        updated_at: joi.number().allow(null, "")
    });

    /**
     * Validates the request body for creating a contract.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ContractDataValidator.createRequestBodySchema);
    }

    /**
     * Validates the request body for creating a contract.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateResponseBody(data: {}): ValidationResult
    {
        return setupValidator(data, ContractDataValidator.createResponseBodySchema);
    }

    /**
     * Validates get by email request body.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetByEmailRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ContractDataValidator.getByEmailRequestBodySchema);
    }

    /**
     * Validates get by id request body.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, ContractDataValidator.getByIdRequestBodySchema);
    }

    /**
     * Schema for validating the output of creating a contract.
     *
     * @private
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ContractDataValidator.outputSchema);
    }

    /**
     * Schema for attributes validating the output of creating a contract.
     *
     * @private
     */
    public static outputAttributesValidate(data: {}): ValidationResult
    {
        return setupValidator(data, ContractDataValidator.outputAttributesSchema);
    }
}
