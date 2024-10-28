import joi, { ArraySchema, ObjectSchema, ValidationResult } from "joi";
import { setupValidator } from "../../../../utils/validator/setupValidator";

/**
 * Class for validating company data using Joi schemas.
 */
export class CompanyDataValidator
{
    /**
     * Schema for validating the request body of creating a company.
     */
    private static createCompanyRequestBodySchema: ObjectSchema = joi.object().keys({
        customer_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        name: joi.string().max(255).required(),
        website: joi.string().uri().max(255).required(),
        nature_of_business: joi.string().max(255).required()
    });

    /**
     * Schema for validating the request body of deleting a company by id.
     */
    private static deleteCompanyRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of get  company by id.
     */
    private static getCompanyByIdRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }).required()
    });

    /**
     * Schema for validating the request body of updating a company.
     */
    private static updateCompanyRequestBodySchema: ObjectSchema = joi.object().keys({
        id: joi.string().max(255).uuid({ version: "uuidv4", separator: "-" }).required(),
        name: joi.string().max(255),
        payment_method_id: joi.string(),
        website: joi.string().uri().max(255).uri(),
        nature_of_business: joi.string().max(255)
    });

    /**
     * Schema for validating the output of a company.
     */
    private static outputSchema: ObjectSchema = joi.object().keys({
        company_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        customer_id: joi.string().uuid({ version: "uuidv4", separator: "-" }).required(),
        payment_method_id: joi.string(),
        name: joi.string().max(255).required(),
        website: joi.string().uri().max(255).required(),
        nature_of_business: joi.string().max(255).required(),
        customer: {
            stripe_id: joi.string()
        },
        created_at: joi.number().required(),
        updated_at: joi.number().required()
    });

    /**
     * Schema for validating the output of a bulk company.
     */
    private static outputCompanySchema: ArraySchema = joi.array().items(CompanyDataValidator.outputSchema);

    /**
     * Validates the request body for creating a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateCreateCompanyRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.createCompanyRequestBodySchema);
    }

    /**
     * Validates the output after delete by id company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateDeleteCompanyRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.deleteCompanyRequestBodySchema);
    }

    /**
     * Validates the output after get company by id.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static validateGetCompanyByIdRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.getCompanyByIdRequestBodySchema);
    }

    /**
     * Validates the output  after updating a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */

    public static validateUpdateCompanyRequestBody(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.updateCompanyRequestBodySchema);
    }

    /**
     * Validates the output of a company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputValidate(data: {}): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputSchema);
    }

    /**
     * Validates the output of list of company.
     *
     * @param data - The data to validate.
     * @returns The validation result.
     */
    public static outputArrayValidate(data: {}[]): ValidationResult
    {
        return setupValidator(data, CompanyDataValidator.outputCompanySchema);
    }
}
