import {
    TemplateDataValidator
} from '@modules/location-service/services/template/validator/TemplateDataValidator';
import joi, { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const generationTemplate = {
    generated_template_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    generated_path: "/templates/location123-template-template123-png.png",
    qr_code: "http://localhost:5200/heroboard/test-location",
    template_id: "template123",
    location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    created_at: Date.now(),
    updated_at: Date.now()
}

const expectValidationError = (result: any, messageFragment: string): void =>
{
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe('TemplateDataValidator', (): void =>
{

    describe('outputValidation', (): void =>
    {
        it('validates the output schema', (): void =>
        {
            const result: ValidationResult = TemplateDataValidator.outputValidate(generationTemplate);
            expect(result.error).toBeUndefined();
        });

        it('returns an error for missing required fields', (): void =>
        {
            const invalidData = { location_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            const result: ValidationResult = TemplateDataValidator.outputValidate(invalidData);
            expectValidationError(result, 'generated_template_id');
        });
    });

    it('should validate generatedTemplateOutputValidate with valid data', (): void =>
    {
        const validData:{id:string}[] = [{ id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' }];

        const validationResult: ValidationResult = TemplateDataValidator.generatedTemplateOutputValidate(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateFetchByLocationIdRequestParams with valid data', (): void =>
    {
        const validData  = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = TemplateDataValidator.validateFetchByLocationIdRequestParams(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateFetchByLocationIdRequestQuery with valid data', (): void =>
    {
        const validData  = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = TemplateDataValidator.validateFetchByLocationIdRequestQuery(validData);

        expect(validationResult).toBeDefined();
    });

    it('should validate validateFetchByLocationIdRequestBody with valid data', (): void =>
    {
        const validData = { id: 'f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c' };

        const validationResult: ValidationResult = TemplateDataValidator.validateFetchByLocationIdRequestBody(validData);

        expect(validationResult).toBeDefined();
    });
});
