import { Constants } from "@common/io/Constants";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

/**
 * Class for validating contract data using joi schemas.
 */
export class ContractWebhookDataValidator
{
    /**
     * Schema for validating the webhook response of a signed contract.
     */
    private static contractWebhookResponseSchema: ObjectSchema = joi.object().keys({
        status: joi.string().required(),
        secret_token: joi.string().required(),
        data: joi.object({
            contract: joi.object({
                id: joi.string().required(),
                title: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                metadata: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                source: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                test: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                contract_pdf_url: joi.string().required(),
                signers: joi.array().items(joi.object({
                    id: joi.string().required(),
                    name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                    email: joi.string().email().required(),
                    mobile: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                    company_name: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
                    events: joi.array().items(joi.object({
                        event: joi.string().required(),
                        timestamp: joi.string().required()
                    })).allow(Constants.NULL),
                    signer_field_values: joi.object().allow(Constants.NULL)
                })).required()
            }).required()
        }).required()
    });

    /**
     * Schema for validating the webhook response of a errored contract.
     */
    private static contractWebhookErroredResponseSchema: ObjectSchema = joi.object().keys({
        status: joi.string().required(),
        secret_token: joi.string().required(),
        data: joi.object({
            error_code: joi.string().required(),
            error_message: joi.string().allow(""),
            contract_id: joi.string().required(),
            metadata: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        })
    });

    /**
     * Schema for validating the base response of a contract webhook.
     */
    private static contractWebhookResponseBaseSchema: ObjectSchema = joi.object().keys({
        status: joi.string().required(),
        secret_token: joi.string().required()
    });

    /**
     * Validate contract signed webhook success response.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateContractSignedWebhookResponse(data: {}): ValidationResult
    {
        return setupValidator(data, ContractWebhookDataValidator.contractWebhookResponseSchema);
    }

    /**
     * Validate contract errored webhook response.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateContractErroredWebhookResponse(data: {}): ValidationResult
    {
        return setupValidator(data, ContractWebhookDataValidator.contractWebhookErroredResponseSchema);
    }

    /**
     * Validate contract webhook base response.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateContractWebhookBaseResponse(data: {}): ValidationResult
    {
        return setupValidator(data, ContractWebhookDataValidator.contractWebhookResponseBaseSchema, false);
    }
}
