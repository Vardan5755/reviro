import {
    ContractDataValidator
} from '@modules/user-service/services/contract/validator/ContractDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const contract = {
    "email": "johndoe@example.com",
    "mobile": "+1234567890",
    "redirect_url":"https://example.com/sign/123",
    "company_name": "Tech Corp",
};

const data = {
    "contract_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de890",
    "id": "c456d8e1-3a4b-5c6d-7e8f-9a01234b5678",
    "customer_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de899",
    "name": "John Doe",
    "locale": "en-US",
    "email": "johndoe@example.com",
    "mobile": "+1234567890",
    "company_name": "Tech Corp",
    "sign_page_url": "https://example.com/sign/123",
    "created_at": 1707408000000,
    "updated_at": 1707408000000
};

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('ContractDataValidator', (): void =>
{
    let result: ValidationResult;
    const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

    describe('validateCreateRequestBody', (): void =>
    {
        it('should validate a valid create request body', (): void =>
        {
            result = ContractDataValidator.validateCreateRequestBody(contract);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required field', (): void =>
        {
            const invalidData = { ...contract, name: undefined };
            result = ContractDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, 'name');
        });
    });

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            result = ContractDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = { ngo_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            result = ContractDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'id');
        });
    });

    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        result = ContractDataValidator.validateGetByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it('should validate fetchByIdRequestBodySchema with valid data', (): void =>
    {
        const validData = { email: 'test@example.com' };

        result = ContractDataValidator.validateGetByEmailRequestBody(validData);

        expect(result).toBeDefined();
    });

    it('should validate outputAttributesValidate with valid data', (): void =>
    {
        result = ContractDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });
});
