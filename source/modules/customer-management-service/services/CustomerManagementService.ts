import { ValidationResult } from "joi";
import { ICustomer } from "./io/ICustomer";
import { CustomerDataValidator } from "./validator/CustomerDataValidator";
import { ValidationError } from "../../../errors/ValidationError";
import Customer from "../../../config/db/models/CustomerModel";
import { ServerError } from "../../../errors/ServerError";

/**
 * Service class for managing customers.
 */
export class CustomerManagementService
{
    private static instance: CustomerManagementService;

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
    public static getInstance(): CustomerManagementService
    {
        if (!CustomerManagementService.instance)
        {
            CustomerManagementService.instance = new CustomerManagementService(Enforce);
        }

        return CustomerManagementService.instance;
    }

    /**
     * Creates a new customer.
     *
     * @param body - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async createCustomer(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateCreateCustomerRequestBody(body);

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
            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${error.message}`);
        }

        return this.validateOutput(customer.dataValues);
    };

    /**
     * Deletes a customer.
     *
     * @param body - The request body containing customer ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer deletion fails.
     */
    public async deleteCustomer(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        // TODO: implement the deleteCustomer

        return { id: "", deleteCount: 0 };
    };

    /**
     * Updates a customer.
     *
     * @param body - The request body containing customer data.
     * @returns The updated customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer update fails.
     */
    public async updateCustomer(body: {}): Promise<ICustomer>
    {
        // TODO: implement the updateCustomer

        return {} as ICustomer;
    }

    /**
     * Gets a customer by ID.
     *
     * @param body - The request body containing customer ID.
     * @returns The customer with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomerById(body: {}): Promise<ICustomer>
    {
        // TODO: implement the getCustomerById

        return {} as ICustomer;
    };

    /**
     * Gets a customer by Email.
     *
     * @param body - The request body containing email.
     * @returns The customer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomerByEmail(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateGetCustomerByEmailRequestBody(body);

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
    public async getCustomerByGoogleId(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateGetCustomerByGoogleIdRequestBody(body);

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
    public async getCustomers(): Promise<ICustomer[]>
    {
        // TODO: implement the getCustomers

        return [] as ICustomer[];
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @param model - The model to validate.
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     */
    private validateOutput(model: Customer): ICustomer
    {
        const outputValidation: ValidationResult = CustomerDataValidator.outputValidate(model);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
