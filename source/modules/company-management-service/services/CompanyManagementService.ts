import { ValidationResult } from "joi";
import { ICompany } from "./io/ICompany";
import { CompanyDataValidator } from "./validator/CompanyDataValidator";
import { ValidationError } from "../../../errors/ValidationError";
import Customer from "../../../config/db/models/Customer";
import { ServerError } from "../../../errors/ServerError";

// TODO: this is a placeholder for the actual implementation of the CompanyManagementService
/**
 * Service class for managing customers.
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
            throw new Error("Error: Instantiation failed: Use CustomerManagementRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CustomerManagementRouter.
     *
     * @returns The singleton instance of CustomerManagementRouter.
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
     * Creates a new customer.
     *
     * @param body - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async createCustomer(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateCreateCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Customer;

        try
        {
            customer = await Customer.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return this.validateOutput(customer.dataValues);
    };

    /**
     * Deletes a customer by ID.
     *
     * @param body - The request body containing customer ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer deletion fails.
     */
    public async deleteCustomer(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = CompanyDataValidator.validateDeleteCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number | null;

        try
        {
            deleteCount = await Customer.destroy({ where: { customer_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${error.message}`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    };

    /**
     * Updates a customer.
     *
     * @param body - The request body containing customer data.
     * @returns The updated customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer update fails.
     */
    public async updateCustomer(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateUpdateCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedCustomer: Customer;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedCustomer]
            ] = await Customer.update(updatedValues, {
                where: { customer_id: id },
                returning: true,
                individualHooks: true
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${error.message}`);
        }

        if (updatedCount === 0)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with ID ${id} not found.`);
        }

        return this.validateOutput(updatedCustomer.dataValues);
    }

    /**
     * Gets a customer by ID.
     *
     * @param body - The request body containing customer ID.
     * @returns The customer with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomerById(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateGetCustomerByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findByPk(validation.value.id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get customer by id with error:  ${error.message}`);
        }

        return this.validateOutput(customer.dataValues);
    };

    /**
     * Gets a customer by Email.
     *
     * @param body - The request body containing email.
     * @returns The customer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomerByEmail(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateGetCustomerByEmailRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findOne({ where: { email: validation.value.email } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find customer with email ${validation.value.email}, error: ${error.message}`);
        }

        if (!customer)
        {
            return null;
        }

        return this.validateOutput(customer.dataValues);
    };

    /**
     * Gets a customer by google ID.
     *
     * @param body - The request body containing google ID.
     * @returns The customer with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomerByGoogleId(body: {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateGetCustomerByGoogleIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findOne({ where: { google_id: validation.value.google_id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find customer with email ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!customer)
        {
            return null;
        }

        return this.validateOutput(customer.dataValues);
    };

    /**
     * Gets all customers with the stops and customers associated to it.
     *
     * @returns An array of all customers.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomers(): Promise<ICompany[]>
    {
        let customers: Customer[];

        try
        {
            customers = await Customer.findAll();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customers with error:  ${error.message}`);
        }

        const customerList: ICompany[] = [];

        for (let customer of customers)
        {
            customerList.push(customer.get({ plain: true }));
        }

        return <Array<ICompany>> this.validateOutputForAll(customerList);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @param model - The model to validate.
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     */
    private validateOutput(model: Customer): ICompany
    {
        const outputValidation: ValidationResult = CompanyDataValidator.outputValidate(model);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };

    private validateOutputForAll(customer: Customer | ICompany[]): ICompany | ICompany[]
    {
        let outputValidation: ValidationResult;

        switch (true)
        {
            case Array.isArray(customer):
                outputValidation = CompanyDataValidator.outputDataValidate(<Array<ICompany>>customer);
                break;
            default:
                outputValidation = CompanyDataValidator.outputValidate(customer);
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
