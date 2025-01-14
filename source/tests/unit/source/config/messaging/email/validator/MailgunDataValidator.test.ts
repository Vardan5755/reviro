import {
    MailgunDataValidator
} from '@config/messaging/email/validator/MailgunDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const mailgun = {
    "from": "sender@example.com",
    "to": "recipient@example.com",
    "subject": "Welcome to Our Service",
    "data": {
        "action": "onboard-customer",
        "customer_id": "013f785e-67d2-4ea8-a757-6e60bfa87be0",
        "first_name": "John",
        "last_name": "Doe"
    }
}



const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('MailgunDataValidator', (): void =>
{

    it('should validate a valid create request body', (): void =>
    {
        const result: ValidationResult = MailgunDataValidator.validateSendOnboardingEmailBody(mailgun);
        expect(result.error).toBeUndefined();
    });

    it('returns an error for missing required field', (): void =>
    {
        const invalidData = { ...mailgun, from: undefined };
        const result: ValidationResult = MailgunDataValidator.validateSendOnboardingEmailBody(invalidData);
        expectValidationError(result, 'from');
    });
});
