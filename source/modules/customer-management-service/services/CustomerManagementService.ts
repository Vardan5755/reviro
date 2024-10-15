import { ValidationResult } from "joi";
import { ICustomer, ICustomerOnboarding } from "./io/ICustomer";
import { ValidationError } from "../../../errors/ValidationError";
import Customer from "../../../config/db/models/Customer";
import { ServerError } from "../../../errors/ServerError";
import { PasswordPayload } from "../../../utils/password/io/PasswordPayload";
import { PasswordManager } from "../../../utils/password/PasswordManager";
import { CustomerDataValidator } from "./validator/CustomerDataValidator";
import { Company } from "../../../config/db/models/Company";
import { Billing } from "../../../config/db/models/Billing";
import { Subscription } from "../../../config/db/models/Subscription";
import { Location } from "../../../config/db/models/Location";
import { PostgresManager } from "../../../config/db/PostgresManager";
import { ICompany } from "../../company-management-service/services/io/ICompany";
import { IBilling } from "../../payment-management-service/services/io/IBilling";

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
        const validation: ValidationResult = CustomerDataValidator.validateOnboardCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const customerOnboardingData: ICustomerOnboarding = validation.value;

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

        const transaction = await PostgresManager.getInstance().sequelizeConfig.transaction();

        try
        {
            const customer: Customer = await Customer.create({
                first_name: customerOnboardingData.first_name,
                last_name: customerOnboardingData.last_name,
                email: customerOnboardingData.email,
                password: passwordPayload.hashedOTP,
                must_change_password: true,
                is_active: true,
                gender: customerOnboardingData.gender,
                landing_number: customerOnboardingData.landing_number,
                source_of_client: customerOnboardingData.source_of_client,
                responsible_sales_agent: customerOnboardingData.responsible_sales_agent,
                business_goals: customerOnboardingData.business_goals,
                lead_id: customerOnboardingData.lead_id
            }, { transaction });

            const companyPromises: Promise<void>[] = customerOnboardingData.companies.map(async (companyData: ICompany) =>
            {
                const company: Company = await Company.create({
                    name: companyData.name,
                    website: companyData.website,
                    nature_of_business: companyData.nature_of_business,
                    customer_id: customer.customer_id
                }, { transaction });

                const locationsData = companyData.locations.map(locationData => ({
                    address: locationData.address,
                    slug: locationData.slug,
                    link: locationData.link,
                    place: locationData.place,
                    place_id: locationData.place_id,
                    customer_id: customer.customer_id,
                    company_id: company.company_id
                }));

                const billingsData = companyData.billings.map((billingData: IBilling) => ({
                    billing_address: billingData.billing_address,
                    billing_street: billingData.billing_street,
                    billing_city: billingData.billing_city,
                    billing_country: billingData.billing_country,
                    billing_postal_code: billingData.billing_postal_code,
                    billing_vat_number: billingData.billing_vat_number,
                    payment_method: billingData.payment_method,
                    tax_id: billingData.tax_id,
                    customer_id: customer.customer_id,
                    company_id: company.company_id
                }));

                const subscriptionsData = companyData.subscriptions.map(subscriptionData => ({
                    subscription_duration: subscriptionData.subscription_duration,
                    subscription_start_date: subscriptionData.subscription_start_date,
                    subscription_billing_start_date: subscriptionData.subscription_billing_start_date,
                    licence_fee: subscriptionData.licence_fee,
                    social_contribution_fee: subscriptionData.social_contribution_fee,
                    licence_billing_cycle: subscriptionData.licence_billing_cycle,
                    customer_id: customer.customer_id,
                    company_id: company.company_id
                }));

                await Promise.all([
                    Location.bulkCreate(locationsData, { transaction }),
                    Billing.bulkCreate(billingsData, { transaction }),
                    Subscription.bulkCreate(subscriptionsData, { transaction })
                ]);
            });

            await Promise.all(companyPromises)
                .then(() => transaction.commit())
                .catch(() => transaction.rollback());
        }
        catch (error)
        {
            await transaction.rollback();

            throw new ServerError(ServerError.INTERNAL, `Failed to onboard customer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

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
    public async deleteCustomer(body: {}): Promise<{ id: string; deleteCount: number }>
    {
        const validation: ValidationResult = CustomerDataValidator.validateDeleteCustomerRequestBody(body);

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
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customer with error:  ${error.message}`);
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
    public async updateCustomer(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateUpdateCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        await this.checkEmailExists(validation.value.email);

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

        return <ICustomer> this.validateOutput(updatedCustomer.dataValues);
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
        const validation: ValidationResult = CustomerDataValidator.validateGetCustomerByIdRequestBody(body);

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
            throw new ServerError(ServerError.INTERNAL, `Failed to get customer by id: ${error.message}`);
        }

        if (!customer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer not found for id: ${validation.value.id}`);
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
            throw new ServerError(ServerError.NOT_FOUND, `Customer with customer id ${validation.value.google_id} does not exists`);
        }

        return <ICustomer> this.validateOutput(customer.dataValues);
    }

    /**
     * Gets all customers with the stops and customers associated to it.
     *
     * @returns An array of all customers.
     * @throws ServerError if customer retrieval fails.
     */
    public async getCustomers(): Promise<ICustomer[]>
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
            throw new ValidationError(ValidationError.INPUT, "Duplicate email.");
        }

        if (existingCustomer)
        {
            throw new ServerError(ServerError.INTERNAL, `User with email ${email} already exists`);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param customer
     */
    private validateOutput(customer: Customer | ICustomer[]): ICustomer | ICustomer[]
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
