import { ValidationResult } from "joi";
import { ICompany } from "./io/ICompany";
import { CompanyDataValidator } from "./validator/CompanyDataValidator";
import { ValidationError } from "../../../errors/ValidationError";
import { Company } from "../../../config/db/models/Company";
import { ServerError } from "../../../errors/ServerError";
import Customer from "../../../config/db/models/Customer";

/**
 * Service class for managing companies.
 */
export class CompanyManagementService
{
    private static instance: CompanyManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    private constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use CompanyManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CompanyManagementRouter.
     *
     * @returns The singleton instance of CompanyManagementRouter.
     */
    public static getInstance(): CompanyManagementService
    {
        if (!CompanyManagementService.instance)
        {
            CompanyManagementService.instance = new CompanyManagementService(Enforce);
        }

        return CompanyManagementService.instance;
    }

    /**
     * Creates a new company.
     *
     * @param body - The request body containing company data.
     * @returns The created company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company creation fails.
     */
    public async createCompany(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateCreateCompanyRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let company: Company;

        try
        {
            company = await Company.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompany> this.validateOutput(company.dataValues);
    };

    /**
     * Deletes a company by ID.
     *
     * @param body - The request body containing company ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company deletion fails.
     */
    public async deleteCompany(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = CompanyDataValidator.validateDeleteCompanyRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number | null;

        try
        {
            deleteCount = await Company.destroy({ where: { company_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete company with error:  ${error.message}`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a company.
     *
     * @param body - The request body containing company data.
     * @returns The updated company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company update fails.
     */
    public async updateCompany(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateUpdateCompanyRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedCompany: Company;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedCompany]
            ] = await Company.update(updatedValues, {
                where: { company_id: id },
                returning: true,
                individualHooks: true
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
     * @returns The company with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company retrieval fails.
     */
    public async getCompanyById(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateGetCompanyByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let company: Company;

        try
        {
            company = await Company.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get company by id with error:  ${error.message}`);
        }

        if (!company)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find company with ${validation.value.id} `);
        }

        return <ICompany> this.validateOutput(company.dataValues);
    };

    /**
     * Gets all companies with the stops and companies associated to it.
     *
     * @returns An array of all companies.
     * @throws ServerError if company retrieval fails.
     */
    public async getCompanies(withCustomers: boolean): Promise<ICompany[]>
    {
        let companies: Company[];

        try
        {
            companies = await Company.findAll({
                include: withCustomers ? [{ model: Customer }] : []
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all companies with error:  ${error.message}`);
        }

        const companyList: ICompany[] = [];

        for (let company of companies)
        {
            companyList.push(company.get({ plain: true }));
        }

        return <Array<ICompany>> this.validateOutput(companyList);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param company
     */
    private validateOutput(company: ICompany | ICompany[]): ICompany | ICompany[]
    {
        let outputValidation: ValidationResult;

        switch (true)
        {
            case Array.isArray(company):
                outputValidation = CompanyDataValidator.outputArrayValidate(<Array<ICompany>>company);
                break;
            default:
                outputValidation = CompanyDataValidator.outputValidate(company);
                break;
        }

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
