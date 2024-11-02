import { ValidationResult } from "joi";
import { ICustomer } from "../io/ICustomer";
import { ValidationError } from "../../../../errors/ValidationError";
import Customer from "../../../../config/db/models/Customer";
import { ServerError } from "../../../../errors/ServerError";
import { PasswordPayload } from "../../../../utils/password/io/PasswordPayload";
import { PasswordManager } from "../../../../utils/password/PasswordManager";
import { CustomerDataValidator } from "../validator/CustomerDataValidator";
import { PostgresManager } from "../../../../config/db/PostgresManager";
import {
    ICompany
} from "../../../company-management-service/services/io/ICompany";
import { FindOptions, Transaction } from "sequelize";
import { Company } from "../../../../config/db/models/Company";
import { Billing } from "../../../../config/db/models/Billing";
import { Subscription } from "../../../../config/db/models/Subscription";
import { Location } from "../../../../config/db/models/Location";
import { CustomerManagementService } from "../CustomerManagementService";

/**
 * Service class for managing customers.
 */
export class CustomerManagementServiceImpl implements CustomerManagementService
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
        if (!CustomerManagementServiceImpl.instance)
        {
            CustomerManagementServiceImpl.instance = new CustomerManagementServiceImpl(Enforce);
        }

        return CustomerManagementServiceImpl.instance;
    }

    /**
     * Creates a new customer.
     *
     * @param body - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async create(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        await this.checkEmailExists(validation.value.email);

        let customer: Customer;

        let passwordPayload: PasswordPayload;

        try
        {
            passwordPayload = await PasswordManager.generateOTP();
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate OTP with error:  ${error.message}`);
        }

        validation.value.password = passwordPayload.hashedOTP;
        validation.value.must_change_password = true;

        try
        {
            customer = await Customer.create(validation.value);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICustomer> this.validateOutput(customer.dataValues);
    };

    /**
     * Onboard a new customer.
     *
     * @param body - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async onboardCustomer(body: {}): Promise<ICustomer>
    {
        const {
            error,
            value: customerData
        } = CustomerDataValidator.validateOnboardCustomerRequestBody(body);

        if (error)
        {
            throw new ValidationError(ValidationError.INPUT, error.message);
        }

        await this.checkEmailExists(customerData.email);

        let passwordPayload: PasswordPayload;

        try
        {
            passwordPayload = await PasswordManager.generateOTP();
        }
        catch (err)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate OTP: ${err.message}`);
        }

        const transaction = await PostgresManager.getInstance().sequelizeConfig.transaction();

        let customer: Customer;

        try
        {
            customer = await Customer.create({
                first_name: customerData.first_name,
                last_name: customerData.last_name,
                email: customerData.email,
                password: passwordPayload.hashedOTP,
                must_change_password: true,
                is_active: true,
                gender: customerData.gender,
                landing_number: customerData.landing_number,
                source_of_client: customerData.source_of_client,
                responsible_sales_agent: customerData.responsible_sales_agent,
                business_goals: customerData.business_goals,
                lead_id: customerData.lead_id
            }, { transaction });
        }
        catch (err)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to onboard customer: ${err.message}`);
        }

        await Promise.all(customerData.companies.map((companyData: ICompany): Promise<{}[]> =>
            this.createAndAssociations(companyData, customer.customer_id, transaction)))
            .then((): Promise<void> => transaction.commit())
            .catch(async (err): Promise<void> =>
            {
                await transaction.rollback();
                throw new ServerError(ServerError.INTERNAL, `Failed to create company or its associations: ${err.message}`);
            });

        return <ICustomer> this.validateOutput(customer.dataValues);
    }

    /**
     * Deletes a customer by ID.
     *
     * @param body - The request body containing customer ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer deletion fails.
     */
    public async delete(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = CustomerDataValidator.validateDeleteRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let deleteCount: number;

        try
        {
            deleteCount = await Customer.destroy({ where: { customer_id: validation.value.id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customer with error:  ${error.message}`);
        }

        if (!deleteCount)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with ID ${validation.value.id} not found.`);
        }

        return { id: validation.value.id, deleteCount: deleteCount };
    }

    /**
     * Updates a customer.
     *
     * @param body - The request body containing customer data.
     * @returns The updated customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer update fails.
     */
    public async update(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateUpdateRequestBody(body);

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

        if (updatedCount === 0 && !updatedCustomer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with ID ${id} not found.`);
        }

        return <ICustomer> this.validateOutput(updatedCustomer.dataValues);
    }

    /**
     * Gets a customer by ID.
     *
     * @param body - The request body containing customer ID.
     * @param options
     * @returns The customer with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchById(body: {}, options: FindOptions = {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findByPk(validation.value.id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get customer by id: ${error.message}`);
        }

        if (!customer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with id: ${validation.value.id} does not exist`);
        }

        return <ICustomer> this.validateOutput(customer.dataValues);
    }

    /**
     * Gets a customer by Email.
     *
     * @param body - The request body containing email.
     * @returns The customer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchByEmail(body: {}): Promise<ICustomer>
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
            throw new ServerError(ServerError.NOT_FOUND, `Customer with email ${validation.value.email} does not exist`);
        }

        return <ICustomer> this.validateOutput(customer.dataValues);
    }

    /**
     * Gets a customer by google ID.
     *
     * @param body - The request body containing google ID.
     * @returns The user with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if user retrieval fails.
     */
    public async fetchByGoogleId(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let user: Customer;

        try
        {
            user = await Customer.findOne({ where: { google_id: validation.value.google_id } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find user with email ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!user)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with email ${validation.value.google_id} does not exist`);
        }

        return <ICustomer> this.validateOutput(user.dataValues);
    };

    /**
     * Gets all customers.
     *
     * @returns An array of all customers.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchAll(): Promise<ICustomer[]>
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

        const customerList: ICustomer[] = [];

        for (let customer of customers)
        {
            customerList.push(customer.get({ plain: true }));
        }

        return <Array<ICustomer>> this.validateOutput(customerList);
    }

    /**
     * Create company and associated entities (locations, billings, subscriptions).
     *
     * @param companyData - The company data.
     * @param customerId - The customer ID.
     * @param transaction - The current transaction.
     */
    private async createAndAssociations(companyData: ICompany, customerId: string, transaction: Transaction): Promise<{}[]>
    {
        try
        {
            const company: Company = await Company.create({
                ...companyData,
                customer_id: customerId
            }, { transaction });

            const bulkCreate = (data, Model) => data.length && Model.bulkCreate(data.map(item => ({
                ...item,
                customer_id: customerId,
                company_id: company.company_id
            })), { transaction });

            return await Promise.all([
                bulkCreate(companyData.locations, Location),
                bulkCreate(companyData.billings, Billing),
                bulkCreate(companyData.subscriptions, Subscription)
            ]);
        }
        catch (err)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company or its associations: ${err.message}`);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param email
     */
    private async checkEmailExists(email: string)
    {
        let existingCustomer: Customer;

        try
        {
            existingCustomer = await Customer.findOne({ where: { email } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find customer with email ${email}, error: ${error.message}`);
        }

        if (existingCustomer)
        {
            throw new ServerError(ServerError.INTERNAL, `User with email ${email} already exist`);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param customer
     */
    public validateOutput(customer: Customer | ICustomer[]): ICustomer | ICustomer[]
    {
        let outputValidation: ValidationResult;

        switch (true)
        {
            case Array.isArray(customer):
                outputValidation = CustomerDataValidator.outputArrayValidate(<Array<ICustomer>>customer);
                break;
            default:
                outputValidation = CustomerDataValidator.outputValidate(customer);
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
