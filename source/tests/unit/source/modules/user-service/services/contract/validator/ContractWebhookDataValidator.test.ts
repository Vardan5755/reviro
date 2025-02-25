import {
    ContractWebhookDataValidator
} from '@modules/user-service/services/contract/validator/ContractWebhookDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const contractResponseSchema = {
        "status": "success",
        "secret_token": "abc123secret",
        "data": {
            "contract": {
                "id": "contract12345",
                "contract_pdf_url": "https://example.com/contract12345.pdf",
                "signers": [
                    {
                        "id": "signer1",
                        "email": "john.doe@example.com"
                    },
                    {
                        "id": "signer2",
                        "email": "jane.smith@example.com"
                    }
                ]
            }
        }
    };

const contractErroredSchema = {
        "status": "error",
        "secret_token": "abc123secret",
        "data": {
            "error_code": "INVALID_CONTRACT",
            "error_message": "The contract ID provided is invalid.",
            "contract_id": "contract12345"
        }
    };

const contractBaseReponseSchema = {
    status:"200",
    secret_token: "abc123secret",
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('ContractWebhookDataValidator', (): void =>
{
    let result: ValidationResult;
    const invalidData = { ngo_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

    describe('validateContractSignedWebhookResponse', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            result = ContractWebhookDataValidator.validateContractSignedWebhookResponse(contractResponseSchema);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...contractResponseSchema, name: undefined };
            result = ContractWebhookDataValidator.validateContractSignedWebhookResponse(invalidData);
            expectValidationError(result, 'name');
        });
    });

    describe('validateContractErroredWebhookResponse', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            result = ContractWebhookDataValidator.validateContractErroredWebhookResponse(contractErroredSchema);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            result = ContractWebhookDataValidator.validateContractErroredWebhookResponse(invalidData);
            expectValidationError(result, 'status');
        });
    });

    describe('validateContractWebhookBaseResponse', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            result = ContractWebhookDataValidator.validateContractWebhookBaseResponse(contractBaseReponseSchema);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            result = ContractWebhookDataValidator.validateContractWebhookBaseResponse(invalidData);
            expectValidationError(result, 'status');
        });
    });
});
