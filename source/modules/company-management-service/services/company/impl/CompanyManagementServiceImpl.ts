import { IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import Billing from "@config/db/models/Billing";
import Company from "@config/db/models/Company";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyManagementService
} from "@modules/company-management-service/services/company/CompanyManagementService";
import {
    CompanyDataValidator
} from "@modules/company-management-service/services/company/validator/CompanyDataValidator";
import {
    ICompany
} from "@modules/company-management-service/services/io/ICompany";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";

/**
 * Service class for managing companies.
 */
export class CompanyManagementServiceImpl implements CompanyManagementService
{
    /**
     * Singleton instance of CompanyManagementService.
     * @private
     */
    private static instance: CompanyManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CompanyManagementService.
     *
     * @returns The singleton instance of CompanyManagementService.
     */
    public static getInstance(): CompanyManagementService
    {
        if (!CompanyManagementServiceImpl.instance)
        {
            CompanyManagementServiceImpl.instance = new CompanyManagementServiceImpl(Enforce);
        }

        return CompanyManagementServiceImpl.instance;
    }

    /**
     * Creates a new company.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The created company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company creation fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let company: Company;

        try
        {
            if (!options.include || !Object.keys(options.include).length)
            {
                options.include = [{ model: Billing, as: "billing" }];
            }

            const { customer_id, ...validData } = validation.value;

            const companyData: Omit<ICompany, string> = {
                customer_id,
                ...validData,
                billing: {
                    customer_id,
                    ...validData.billing
                }
            };

            // const compressedImage: Buffer = await FileHelper.compressImage(validation.value.image);
            {
                company = await Company.create(
                    companyData
                    // image: compressedImage
                    , { ...options });
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompany> this.validateOutput(company.toJSON<ICompany>());
    };

    /**
     * Deletes a company by ID.
     *
     * @param body - The request body containing company ID.
     * @param options - The options for the query.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company deletion fails.
     */
    public async delete(body: {}, options: FindOptions = {}): Promise<IDeleteBody>
    {
        const validation: ValidationResult = CompanyDataValidator.validateDeleteRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Company.destroy({ where: { company_id: validation.value.id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete company with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a company.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The updated company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company update fails.
     */
    public async update(body: {}, options: FindOptions = {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedCompany: Company;
        let updatedCount: number;

        try
        {
            // if (updatedValues?.image)
            // {
            //     updatedValues.image = await FileHelper.compressImage(validation.value.image);
            // }

            [
                updatedCount,
                [updatedCompany]
            ] = await Company.update(updatedValues, {
                where: { company_id: id },
                returning: true,
                individualHooks: true,
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedCompany)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with ID ${id} not found.`);
        }

        return <ICompany> this.validateOutput(updatedCompany.dataValues);
    }

    /**
     * Gets a company by ID.
     *
     * @param body - The request body containing company ID.
     * @param options - The options for the query.
     * @returns The company with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchById(body: {}, options: FindOptions = {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let company: Company;

        try
        {
            company = await Company.findByPk(validation.value.id, {
                ...options,
                include: [
                    Billing,
                    {
                        model: CompanyMetrics,
                        attributes: [
                            "company_id",
                            "total_reviews",
                            "total_good",
                            "total_bad",
                            "rating",
                            "total_trees"
                        ]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get company by id with error:  ${error.message}`);
        }

        if (!company)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find company with ${validation.value.id} `);
        }

        return <ICompany> this.validateOutput(company.toJSON<ICompany>());
    };

    /**
     * Gets all companies with the specified options.
     *
     * @param params - The pagination parameters.
     * @param options - The options for the query.
     * @returns An array of all companies.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<ICompany>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "company_id",
            searchFields: ["name"]
        });

        let companies: IPaginatedResult<Company>;

        try
        {
            companies = await PaginationUtils.paginate(Company, paginationParams, {
                where: filters, ...options,
                include: [
                    { model: Billing },
                    {
                        model: CompanyMetrics,
                        attributes: [
                            "company_id",
                            "total_reviews",
                            "total_good",
                            "total_bad",
                            "rating",
                            "total_trees"
                        ]
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all companies with error:  ${error.message}`);
        }

        return <IPaginatedResult<ICompany>> this.validateOutput(companies, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param company - The company to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(company: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ICompany | ICompany[] | IPaginatedResult<ICompany>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: CompanyDataValidator.outputValidate,
            [ValidationTypes.ALL]: CompanyDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: CompanyDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](company);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
