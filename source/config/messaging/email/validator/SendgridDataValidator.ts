import { Constants } from "@common/io/Constants";
import {
    Actions
} from "@modules/notification-service/messaging/rabbit/io/Actions";
import { setupValidator } from "@utils/validator/setupValidator";
import joi, { ObjectSchema, ValidationResult } from "joi";

export class SendgridDataValidator
{
    /**
     * Schema for validating the request body of sending an onboarding email.
     *
     * @private
     */
    private static sendOnboardingEmailBodySchema: ObjectSchema = joi.object().keys({
        from: joi.string().email().required(),
        to: joi.string().email().required(),
        subject: joi.string().required(),
        data: joi.object({
            action: joi.string().valid(Actions.ONBOARD_CUSTOMER, Actions.FORGOT_PASSWORD).required(),
            access_token: joi.string().required(),
            customer_id: joi.string().uuid({
                version: Constants.UUIDV4,
                separator: Constants.SEPARATOR
            }).required(),
            first_name: joi.when("action", {
                is: Actions.ONBOARD_CUSTOMER,
                then: joi.string().required(),
                otherwise: joi.string().allow("").allow(null)
            }),
            last_name: joi.when("action", {
                is: Actions.ONBOARD_CUSTOMER,
                then: joi.string().required(),
                otherwise: joi.string().allow("").allow(null)
            })
        }).required()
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
}
