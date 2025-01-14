import {
    PasswordValidator
} from '@modules/auth-service/controllers/validator/PasswordValidator';
import { ValidationResult } from 'joi';

jest.mock('@utils/validator/SetupValidator', () => ({
    setupValidator: jest.fn((data:any, schema:any):any => schema.validate(data))
}));

describe('PasswordValidator', (): void =>
{
    describe('validateCreatePasswordRequestBody', (): void =>
    {
        it('should return validation success for valid basic login request body', (): void =>
        {
            const validData = {
                password: 'securepassword123'
            };

            const result: ValidationResult = PasswordValidator.validateCreatePasswordRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });


        it('should return validation error for missing required fields in basic create password request body', (): void =>
        {
            const invalidData = {};

            const result: ValidationResult = PasswordValidator.validateCreatePasswordRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"password" is required/);
        });
    });

    describe('validateForgotPasswordRequestBody', (): void =>
    {
        it('should return validation success for valid login request body', (): void =>
        {
            const validData = {
                email: 'securepassword123@gmail.com',
            };

            const result: ValidationResult = PasswordValidator.validateForgotPasswordRequestBody(validData);

            expect(result.error).toBeUndefined();
            expect(result.value).toEqual(validData);
        });

        it('should return validation error for invalid email in forgot password request body', (): void =>
        {
            const invalidData = {
                email: 'securepassword123gmail.com',
            };

            const result: ValidationResult = PasswordValidator.validateForgotPasswordRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toContain(
                `\"email\" must be a valid email`
            );
        });

        it('should return validation error for missing required login type in login request body', (): void =>
        {
            const invalidData = {};

            const result: ValidationResult = PasswordValidator.validateForgotPasswordRequestBody(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error?.message).toMatch(/"email" is required/);
        });
    });
});
