import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { BillingCycle } from "@modules/payment-service/services/io/ISubscription";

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
        company_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        logo_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        mobile: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_company: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_address: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_zip: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_city: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_country: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_vat: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        start_date: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        amount: joi.number().allow(Constants.NULL),
        period: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        duration: joi.number().allow(Constants.NULL),
        licence_billing_cycle: joi.string().valid(...Object.values(BillingCycle)).allow(Constants.NULL),
        licence_fee: joi.number().allow(Constants.NULL),
        social_contribution_fee: joi.number().allow(Constants.NULL),
        location_count: joi.number().allow(Constants.NULL),
        one_off_price: joi.number().allow(Constants.NULL)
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
                title: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                metadata: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                source: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                test: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                signers: joi.array().items(
                    joi.object({
                        id: joi.string().required(),
                        name: joi.string().required(),
                        email: joi.string().email().required(),
                        mobile: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                        company_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                        redirect_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                        sign_page_url: joi.string().uri().required()
                    })
                ).allow(Constants.NULL)
            }).allow(Constants.NULL)
        }).allow(Constants.NULL)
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
        mobile: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        locale: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        company_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        redirect_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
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
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).allow(Constants.NULL, Constants.EMPTY_STRING),
        id: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        email: joi.string().email().allow(Constants.NULL, Constants.EMPTY_STRING),
        mobile: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        company_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        redirect_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        sign_page_url: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        created_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING),
        updated_at: joi.number().allow(Constants.NULL, Constants.EMPTY_STRING)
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
