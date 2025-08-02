import { Constants } from "@common/io/Constants";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { setupValidator } from "@utils/validator/SetupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";
import { SupportedLocale } from "@common/io/enum/Language";

export class SendgridDataValidator
{
    /**
     * Schema for validating the base email body.
     *
     * @private
     */
    private static baseEmailBodySchema: ObjectSchema = joi.object().keys({
        from: joi.string().email().required(),
        to: joi.string().email().required(),
        subject: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
        data: joi.object().keys({
            action: joi.string().valid(...Object.values(Actions)).required()
        })
    });

    /**
     * Schema for validating the request body of sending an onboarding email.
     *
     * @private
     */
    private static sendOnboardingEmailBodySchema: ObjectSchema = joi.object().keys({
        action: joi.string().valid(...Object.values(Actions)).required(),
        access_token: joi.string().required(),
        customer_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        user_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }),
        first_name: joi.when("action", {
            is: Actions.ONBOARD_CUSTOMER,
            then: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            otherwise: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        }),
        last_name: joi.when("action", {
            is: Actions.ONBOARD_CUSTOMER,
            then: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING),
            otherwise: joi.string().allow(Constants.NULL, Constants.EMPTY_STRING)
        })
    }).xor("user_id", "customer_id");


    /**
     * Schema for validating the request body of sending a certificate email.
     *
     * @private
     */
    private static sendCertificateEmailBody: ObjectSchema = joi.object().keys({
        action: joi.string().valid(...Object.values(Actions)).required(),
        review_id: joi.string().uuid({
            version: Constants.UUIDV4,
            separator: Constants.SEPARATOR
        }).required(),
        first_name: joi.string().required(),
        last_name: joi.string().required(),
        locale: joi.string().default(SupportedLocale.EN),
        location_name: joi.string().required()
    });

    /**
     * Schema for validating the request body of sending an order files email.
     *
     * @private
     */
    private static sendOrderFilesBody: ObjectSchema = joi.object().keys({
        action: joi.string().valid(...Object.values(Actions)).required(),
        files_path: joi.string().required(),
        file_name: joi.string().required(),
        full_name: joi.string().required()
    });

    /**
     * Validates the request body for sending an onboarding email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSendOnboardingEmailBody(data: {}): ValidationResult
    {
        return setupValidator(data, SendgridDataValidator.sendOnboardingEmailBodySchema);
    }

    /**
     * Validates the base email body.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateBaseEmailBody(data: {}): ValidationResult
    {
        return setupValidator(data, SendgridDataValidator.baseEmailBodySchema, false);
    }

    /**
     * Validates the request body for sending a certificate email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSendCertificateEmailBody(data: {}): ValidationResult
    {
        return setupValidator(data, SendgridDataValidator.sendCertificateEmailBody, false);
    }

    /**
     * Validates the request body for sending an order files email.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateSendOrderFilesEmailBody(data: {}): ValidationResult
    {
        return setupValidator(data, SendgridDataValidator.sendOrderFilesBody);
    }
}
