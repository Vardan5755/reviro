import { ValidationTypes } from "@common/io/ResponseTypes";
import Billing from "@config/db/models/Billing";
import Customer from "@config/db/models/Customer";
import { PostgresManager } from "@config/db/PostgresManager";
import { Actions } from "@config/rabbit/io/Actions";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyManagementServiceImpl
} from "@modules/company-management-service/services/company/impl/CompanyManagementServiceImpl";
import {
    ICompany
} from "@modules/company-management-service/services/io/ICompany";
import {
    ILocation
} from "@modules/location-management-service/services/io/ILocation";
import {
    LocationManagementServiceImpl
} from "@modules/location-management-service/services/location/impl/LocationManagementServiceImpl";
import {
    ShippingManagementServiceImpl
} from "@modules/payment-management-service/services/shipping/impl/ShippingManagementServiceImpl";
import {
    SubscriptionManagementServiceImpl
} from "@modules/payment-management-service/services/subscription/impl/SubscriptionManagementServiceImpl";
import {
    CustomerManagementService
} from "@modules/user-management-service/services/customer/CustomerManagementService";
import {
    CustomerDataValidator
} from "@modules/user-management-service/services/customer/validator/CustomerDataValidator";
import {
    ICompanyOnboarding,
    ICustomer,
    ICustomerOnboarding,
    ISpot,
    OnboardingStatuses
} from "@modules/user-management-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { PaginationUtils } from "@utils/pagination/PaginationUtils";
import { ValidationResult } from "joi";

import pino from "pino";
import { FindOptions, Transaction } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing customers.
 */
export class CustomerManagementServiceImpl implements CustomerManagementService
{
    /**
     * Singleton instance of CustomerManagementRouter.
     */
    private static instance: CustomerManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerManagementRouter.getInstance() instead of new.");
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
     * @param options
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        await this.checkEmailExists(validation.value.email);

        let customer: Customer;

        try
        {
            // const compressedImage: Buffer = await FileHelper.compressImage(validation.value.image);

            customer = await Customer.create({
                ...validation.value
                // image: compressedImage
            }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICustomer> this.validateOutput(customer.toJSON<ICustomer>());
    };

    /**
     * Onboard a new customer.
     *
     * @param body - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async onboard(body: {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateOnboardCustomerRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const customerOnboarding: ICustomerOnboarding = validation.value;

        await this.checkEmailExists(customerOnboarding.customer.email);

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let customer: ICustomer;

        try
        {
            customer = await this.create({
                first_name: customerOnboarding.customer.first_name,
                last_name: customerOnboarding.customer.last_name,
                email: customerOnboarding.customer.email,
                image: customerOnboarding.customer.image,
                phone_number: customerOnboarding.customer.phone_number,
                onboarding_status: OnboardingStatuses.CREATED,
                is_active: false,
                gender: customerOnboarding.customer.gender,
                landline_number: customerOnboarding.customer.landline_number,
                source_of_client: customerOnboarding.customer.source_of_client,
                responsible_sales_agent: customerOnboarding.customer.responsible_sales_agent,
                business_goals: customerOnboarding.customer.business_goals,
                lead_id: customerOnboarding.customer.lead_id
            }, { transaction });
        }
        catch (err)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to onboard customer: ${err.message}`);
        }

        await Promise.all(customerOnboarding.companies.map((companyData: ICompanyOnboarding): Promise<void> =>
            this.createAssociations(companyData, customer.customer_id, transaction)))
            .then(async (): Promise<void> => await transaction.commit())
            .catch(async (err): Promise<void> =>
            {
                logger.error(`Failed to create company or its associations: ${err.message}`);
                await transaction.rollback();
                throw err;
            });

        await RabbitManager.getInstance().publish({
            action: Actions.ONBOARD_CUSTOMER,
            customer_id: customer.customer_id,
            email: customer.email,
            first_name: customer.first_name,
            last_name: customer.last_name
        });

        return customer;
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
            // if (updatedValues?.image)
            // {
            //     updatedValues.image = await FileHelper.compressImage(validation.value.image);
            // }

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

        return <ICustomer> this.validateOutput(updatedCustomer.toJSON<ICustomer>());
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

        return <ICustomer> this.validateOutput(customer.toJSON<ICustomer>());
    }

    /**
     * Gets a customer by Email.
     *
     * @param body - The request body containing email.
     * @param shouldThrow - A flag to determine if an error should be thrown if the customer is not found.
     * @returns The customer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchByEmail(body: {}, shouldThrow: boolean = true): Promise<ICustomer>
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
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Customer with email ${validation.value.email} not found.`);
            }

            return null;
        }

        return <ICustomer> this.validateOutput(customer.dataValues);
    }

    /**
     * Gets a customer by google ID.
     *
     * @param body - The request body containing google ID.
     * @param shouldThrow - A flag to determine if an error should be thrown if the customer is not found.
     * @returns The customer with the specified Google ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchByGoogleId(body: {}, shouldThrow: boolean = true): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody(body);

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
            throw new ServerError(ServerError.INTERNAL, `Failed to find customer with google id ${validation.value.google_id}, error: ${error.message}`);
        }

        if (!customer)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Customer with google ID ${validation.value.google_id} not found.`);
            }

            return null;
        }

        return <ICustomer> this.validateOutput(customer.toJSON<ICustomer>());
    };

    /**
     * Gets all customers.
     *
     * @param params - The pagination parameters.
     * @param options - The query options.
     * @returns An array of all customers.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<ICustomer>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "customer_id",
            searchFields: [
                "first_name",
                "last_name"
            ]
        });

        let customers: IPaginatedResult<Customer>;

        try
        {
            customers = await PaginationUtils.paginate(Customer, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customers with error:  ${error.message}`);
        }

        const plainCustomers: ICustomer[] = [];

        for (const customer of customers.data)
        {
            plainCustomers.push(customer.toJSON<ICustomer>());
        }

        return <IPaginatedResult<ICustomer>> this.validateOutput({
            data: plainCustomers,
            pages: customers.pages
        }, Object.keys(options).length ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

    /**
     * Create company and associated entities (locations, billings, subscriptions).
     *
     * @param companyData - The company data.
     * @param customerId - The customer ID.
     * @param transaction
     */
    private async createAssociations(companyData: ICompanyOnboarding, customerId: string, transaction: Transaction): Promise<void>
    {
        let company: ICompany;

        try
        {
            company = await CompanyManagementServiceImpl.getInstance().create({
                ...companyData,
                customer_id: customerId,
                billing: { ...companyData.billing, customer_id: customerId }
            }, { include: { model: Billing }, transaction });
        }
        catch (err)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company: ${err.message}`);
        }

        try
        {
            await this.bulkCreateLocationsWithAssociations(companyData, company.company_id, customerId, transaction);
        }
        catch (err)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create locations with error: ${err.message}`);
        }
    }

    /**
     * Bulk create locations with associated entities (subscription, shipping).
     *
     * @param companyData - The company data.
     * @param companyId - The company ID.
     * @param customerId - The customer ID.
     * @param transaction - The transaction.
     * @private
     */
    private async bulkCreateLocationsWithAssociations(companyData: ICompanyOnboarding, companyId: string, customerId: string, transaction: Transaction)
    {
        const locations: ILocation[] = companyData.locations.map((location: ISpot) => ({
            ...location,
            subscription: {
                ...companyData.subscription,
                customer_id: customerId,
                company_id: companyId
            },
            shipping: location.same_as_billing
                ? {
                    ...companyData.billing,
                    customer_id: customerId,
                    company_id: companyId
                }
                : location.startup_box === false
                    ? {
                        customer_id: customerId,
                        company_id: companyId,
                        street: null,
                        city: null,
                        country: null,
                        postcode: null
                    }
                    : {
                        ...location.shipping,
                        customer_id: customerId,
                        company_id: companyId
                    },
            company_id: companyId,
            customer_id: customerId
        }));

        const createdLocations: ILocation[] = [];

        for (const locationData of locations)
        {
            const location: ILocation = await this.createLocationWithAssociations(locationData, transaction);
            createdLocations.push(location);
        }

        return createdLocations;
    }

    /**
     * Create location with associated entities (subscription, shipping).
     *
     * @param locationData - The location data.
     * @param transaction - The transaction.
     * @private
     */
    private async createLocationWithAssociations(locationData: ILocation, transaction: Transaction): Promise<ILocation>
    {
        const location: ILocation = await LocationManagementServiceImpl.getInstance().create({
            ...locationData,
            customer_id: locationData.customer_id,
            company_id: locationData.company_id
        }, { transaction });

        if (locationData.subscription)
        {
            await SubscriptionManagementServiceImpl.getInstance().create(
                {
                    ...locationData.subscription,
                    location_id: location.location_id,
                    customer_id: locationData.customer_id,
                    company_id: locationData.company_id
                },
                { transaction }
            );
        }

        if (locationData.shipping)
        {
            await ShippingManagementServiceImpl.getInstance().create({
                ...locationData.shipping,
                location_id: location.location_id
            }, { transaction });
        }

        return location;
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
            throw new ServerError(ServerError.INTERNAL, `Customer with email ${email} already exist`);
        }
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param customer - The customer to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(customer: {} | {} [], type: ValidationTypes = ValidationTypes.SINGLE): ICustomer | ICustomer[] | IPaginatedResult<ICustomer>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: CustomerDataValidator.outputValidate,
            [ValidationTypes.ALL]: CustomerDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: CustomerDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](customer);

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
