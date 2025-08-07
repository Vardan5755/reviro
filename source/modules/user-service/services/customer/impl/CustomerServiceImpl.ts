import { Constants } from "@common/io/Constants";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import Billing from "@config/db/models/Billing";
import Customer from "@config/db/models/Customer";
import Role from "@config/db/models/Role";
import Subscription from "@config/db/models/Subscription";
import { PostgresManager } from "@config/db/PostgresManager";
import { IRoleTypes } from "@config/init/auth/AuthData";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import Config from "@config/system-config/Config";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { AuthConstants } from "@modules/auth-service/controllers/io/AuthConstants";
import { CompanyServiceImpl } from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import {
    CustomerOrderServiceImpl
} from "@modules/fulfillment-service/services/customer-order/impl/CustomerOrderServiceImpl";
import { CustomerOrderStatus } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import { ItemServiceImpl } from "@modules/fulfillment-service/services/item/impl/ItemServiceImpl";
import { IItem } from "@modules/fulfillment-service/services/item/io/IItem";
import { PartnerServiceImpl } from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import { IPartner } from "@modules/fulfillment-service/services/partner/io/IPartner";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { ICreatePayment, ICreatePaymentCompanyData } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { IPeriod } from "@modules/payment-service/services/io/ISubscription";
import { StripeServiceImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceImpl";
import { StripeServiceSelfImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceSelfImpl";
import { ICheckoutSession, IPrice } from "@modules/payment-service/services/stripe/io/IStripe";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import { CustomerService } from "@modules/user-service/services/customer/CustomerService";
import { CustomerDataValidator } from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { IAdversusPayload, IAdversusResponse } from "@modules/user-service/services/io/IAdversus";
import {
    ICompanyOnboarding,
    ICustomer,
    ICustomerOnboarding,
    ISpot,
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import { PaymentUtils } from "@utils/common/PaymentUtils";
import { DateUtils } from "@utils/date/DateUtils";
import { FilterUtils } from "@utils/filters/FilterUtils";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { IPasswordPayload } from "@utils/password/io/IPasswordPayload";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Op, Transaction, WhereOptions } from "sequelize";
import process from "node:process";
import { BadRequestError } from "@errors/BadRequestError";
import { UserUtils } from "@utils/user/UserUtils";
import { StripeService } from "@modules/payment-service/services/stripe/StripeService";
import { IGenerateTemplateGroup } from "@modules/location-service/services/template/generator/io/IGenerator";
import { TemplateServiceImpl } from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { v4 as uuidv4 } from "uuid";
import { HashUtils } from "@utils/hash/HashUtils";
import { HashAlgorithms, HashAlgorithmsDigest } from "@common/io/enum/Hash";
import Company from "@config/db/models/Company";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing customers.
 */
export class CustomerServiceImpl implements CustomerService
{
    /**
     * Singleton instance of CustomerService.
     */
    private static instance: CustomerService;

    /**
     * Stripe service instance.
     * @private
     */

    private stripeService: StripeService;

    /**
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param stripeService - The Stripe service instance.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, stripeService: StripeService, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerRouter.getInstance() instead of new.");
        }

        this.stripeService = stripeService;
        this.cacheUtils = cacheUtils;
    }

    /**
     * Gets the singleton instance of CustomerRouter.
     *
     * @returns The singleton instance of CustomerRouter.
     */
    public static getInstance(): CustomerService
    {
        if (!CustomerServiceImpl.instance)
        {
            CustomerServiceImpl.instance = new CustomerServiceImpl(Enforce, StripeServiceImpl.getInstance(), RedisCacheUtils.getInstance());
        }

        return CustomerServiceImpl.instance;
    }

    /**
     * Creates a new customer.
     *
     * @param body - The request body containing customer data.
     * @param options - The query options.
     * @param checkDuplicateEmail - A flag to indicate if there is a need to check for duplicate email.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async create(body: Partial<ICustomer>, options: FindOptions = {}, checkDuplicateEmail: boolean = true): Promise<ICustomer>
    {
        if (checkDuplicateEmail)
        {
            await UserUtils.checkEmailExists<Customer>(Customer, body.email, ResourceTypes.CUSTOMER);
        }

        let transaction: Transaction = null;

        if (!options.transaction)
        {
            transaction = await PostgresManager.getInstance().sequelize.transaction();
            options.transaction = transaction;
        }

        let customer: Customer;

        try
        {
            const customer_id: string = uuidv4();
            const customer_short_id: string =
                HashUtils.generateHashAndSlice(customer_id, HashAlgorithms.SHA_1, HashAlgorithmsDigest.HEX, 3);

            customer = await Customer.create({ customer_id, customer_short_id, ...body }, options);

            if (!body.is_self_onboarded)
            {
                const roleCustomer: Role = await Role.findOne({
                    where: { name: IRoleTypes.Customer },
                    transaction: options.transaction
                });

                await customer.$set("roles", [roleCustomer], { transaction: options.transaction });
            }

            if (transaction)
            {
                await transaction.commit();
            }
        }
        catch (error)
        {
            if (transaction)
            {
                await transaction.rollback();
            }

            throw new ServerError(ServerError.INTERNAL, `Failed to create customer with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER, CacheKeys.CUSTOMER_ORDER);

        return <ICustomer> this.validateOutput(customer.toJSON<ICustomer>(), body.is_self_onboarded ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
    };

    /**
     * Onboard a new customer.
     *
     * @param customerOnboarding - The request body containing customer data.
     * @param _options - The query options.
     * @param service_data - The service data containing user information.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async onboard(customerOnboarding: ICustomerOnboarding, _options: FindOptions = {}, service_data: IServiceData): Promise<ICustomer>
    {
        await UserUtils.checkEmailExists<Customer>(Customer, customerOnboarding.customer.email, ResourceTypes.CUSTOMER);

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let customer: ICustomer;

        try
        {
            const password: IPasswordPayload = await PasswordUtils.generatePassword();

            customer = await this.create({
                first_name: customerOnboarding.customer.first_name,
                last_name: customerOnboarding.customer.last_name,
                customer_call_date: customerOnboarding.customer.customer_call_date,
                email: customerOnboarding.customer.email,
                image: customerOnboarding.customer.image,
                phone_number: customerOnboarding.customer.phone_number,
                onboarding_status: OnboardingStatuses.CREATED,
                is_self_onboarded: false,
                must_change_password: true,
                password: password.hashedPassword,
                gender: customerOnboarding.customer.gender,
                title: customerOnboarding.customer.title,
                landline_number: customerOnboarding.customer.landline_number,
                source_of_client: customerOnboarding.customer.source_of_client,
                stripe_account: customerOnboarding.customer.stripe_account,
                responsible_sales_agent: customerOnboarding.customer.responsible_sales_agent,
                business_goals: customerOnboarding.customer.business_goals,
                lead_id: customerOnboarding.customer.lead_id
            }, { transaction }, false);
        }
        catch (err)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to onboard customer: ${err.message}`);
        }

        try
        {
            const createPaymentCompanyData: ICreatePaymentCompanyData[] =
                await Promise.all(
                    customerOnboarding.companies.map((companyData: ICompanyOnboarding): Promise<ICreatePaymentCompanyData> =>
                        this.createAssociations(companyData, customer.customer_id, customer.stripe_account, transaction, service_data))
                );

            await this.createSubscription(customer, createPaymentCompanyData, transaction);

            await this.publishEvents(customer);

            await transaction.commit();

            const locations: ILocation[] = createPaymentCompanyData.map(
                (companyData: ICreatePaymentCompanyData): ILocation[] => companyData.locations
            ).flat();

            await Promise.all(locations.map(
                async (location: ILocation): Promise<IGenerateTemplateGroup> =>
                    TemplateServiceImpl.getInstance().fetchByLocationId({ location_id: location.location_id })
            ));

            // TODO: Handle this using queue
            await ReviewServiceImpl.getInstance().initiateFetchReviewsJob(locations);
        }
        catch (err)
        {
            await transaction.rollback();
            logger.error(`Failed to create company or its associations: ${err.message}`);
            throw err;
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER);

        return customer;
    }

    /**
     * Self onboard a new customer.
     *
     * @param customerOnboarding - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async selfOnboard(customerOnboarding: ICustomerOnboarding): Promise<Partial<ICustomer>>
    {
        await UserUtils.checkEmailExists<Customer>(Customer, customerOnboarding.customer.email, ResourceTypes.CUSTOMER);

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let customer: ICustomer;

        try
        {
            const password: IPasswordPayload = await PasswordUtils.generatePassword();

            customer = await this.create({
                first_name: customerOnboarding.customer.first_name,
                last_name: customerOnboarding.customer.last_name,
                customer_call_date: customerOnboarding.customer.customer_call_date,
                email: customerOnboarding.customer.email,
                image: customerOnboarding.customer.image,
                phone_number: customerOnboarding.customer.phone_number,
                onboarding_status: OnboardingStatuses.CREATED,
                is_self_onboarded: true,
                must_change_password: true,
                password: password.hashedPassword,
                gender: customerOnboarding.customer.gender,
                title: customerOnboarding.customer.title,
                landline_number: customerOnboarding.customer.landline_number,
                source_of_client: customerOnboarding.customer.source_of_client,
                stripe_account: customerOnboarding.customer.stripe_account,
                responsible_sales_agent: customerOnboarding.customer.responsible_sales_agent,
                business_goals: customerOnboarding.customer.business_goals,
                lead_id: customerOnboarding.customer.lead_id
            }, { transaction }, false);
        }
        catch (err)
        {
            await transaction.rollback();
            throw new ServerError(ServerError.INTERNAL, `Failed to self onboard customer: ${err.message}`);
        }

        await Promise.all(customerOnboarding.companies.map((companyData: ICompanyOnboarding): Promise<ICompany> =>
            this.createAssociationsSelf(companyData, customer.customer_id, customer.stripe_account, transaction)))
            .then(async (): Promise<void> => await transaction.commit())
            .catch(async (err): Promise<void> =>
            {
                logger.error(`Self: Failed to create company or its associations: ${err.message}`);
                await transaction.rollback();
                throw err;
            });

        const access_token: string = AuthenticationService.generateJWT({ login_type: LoginTypes.CUSTOMER_LOGIN }, {
            subject: customer.customer_id,
            expiresIn: Constants.DEFAULT_JWT_EXPIRATION
        });

        SocketManager.getInstance().broadcast(SocketEvents.SELF_ONBOARDING, customer);

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER);

        return {
            ...customer,
            access_token: `${AuthConstants.BEARER_PREFIX}${access_token}`
        };
    }

    /**
     * Deletes a customer by ID.
     *
     * @param body - The request body containing customer ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;

        let customer: Customer;

        try
        {
            customer = await Customer.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customer with error:  ${error.message}`);
        }

        if (!customer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with ID ${id} not found.`);
        }

        try
        {
            await FileUtils.deleteImage(customer.image);
            await customer.destroy();
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete customer images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER);

        return { id };
    }

    /**
     * Updates a customer.
     *
     * @param body - The request body containing customer data.
     * @param options - The query options.
     * @returns The updated customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer update fails.
     */
    public async update(body: Partial<ICustomer>, options: FindOptions = {}): Promise<ICustomer>
    {
        const { id, is_role_needed = false, ...updatedValues } = body;

        let customerToUpdate: Customer;

        try
        {
            customerToUpdate = await Customer.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update customer with error:  ${error.message}`);
        }

        if (!customerToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with ID ${id} not found.`);
        }

        if (updatedValues.password)
        {
            try
            {
                const hashedPassword: IPasswordPayload = await PasswordUtils.generatePassword(updatedValues.password);
                updatedValues.password = hashedPassword.hashedPassword;
            }
            catch (error)
            {
                throw new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${error.message}`);
            }
        }

        let transaction: Transaction = null;

        if (!options.transaction)
        {
            transaction = await PostgresManager.getInstance().sequelize.transaction();
            options.transaction = transaction;
        }

        try
        {
            if (is_role_needed)
            {
                const roleCustomer: Role = await Role.findOne({
                    where: { name: IRoleTypes.Customer },
                    transaction: options.transaction
                });

                await customerToUpdate.$set("roles", [roleCustomer], { transaction: options.transaction });
            }

            await customerToUpdate.update(updatedValues, { transaction: options.transaction });

            if (Object.keys(updatedValues).includes("image"))
            {
                await FileUtils.deleteImage(customerToUpdate.image);
            }

            if (transaction)
            {
                await transaction.commit();
            }

            await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.CUSTOMER);

            return <ICustomer> this.validateOutput(customerToUpdate.toJSON<ICustomer>());
        }
        catch (error)
        {
            if (transaction)
            {
                await transaction.rollback();
            }
            throw new ServerError(ServerError.INTERNAL, `Failed to update customer with error:  ${error.message}`);
        }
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
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<ICustomer>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.CUSTOMER);
        const cachedCustomer: ICustomer = await this.cacheUtils.get<ICustomer>(cacheKey);

        if (cachedCustomer)
        {
            return cachedCustomer;
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findByPk(id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get customer by id: ${error.message}`);
        }

        if (!customer)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Customer with id: ${id} does not exist`);
        }

        const validatedOutput = <ICustomer> this.validateOutput(customer.toJSON<ICustomer>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    }

    /**
     * Gets a customer state by ID.
     *
     * @param body - The request body containing customer ID.
     * @param shouldThrow - A flag to determine if an error should be thrown if the customer is not found.
     * @returns The customer with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchCurrentStateByEmail(body: Partial<IById>, shouldThrow: boolean = false): Promise<Partial<ICustomer>>
    {
        const { email } = body;
        const cacheKey: string = this.cacheUtils.hashCacheKey(email, CacheKeys.CUSTOMER);

        const cachedCustomer: ICustomer = await this.cacheUtils.get<ICustomer>(cacheKey);

        if (cachedCustomer)
        {
            return cachedCustomer;
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findOne({ where: { email } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get customer current state by email: ${email}: ${error.message}`);
        }

        if (!customer)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `State: Customer with email: ${email} does not exist`);
            }

            return null;
        }

        const access_token: string = AuthenticationService.generateJWT({ login_type: LoginTypes.CUSTOMER_LOGIN }, {
            subject: customer.customer_id,
            expiresIn: Constants.DEFAULT_JWT_EXPIRATION
        });

        const authCustomerPayload = {
            access_token: `${AuthConstants.BEARER_PREFIX}${access_token}`,
            ...customer.toJSON<ICustomer>()
        };

        const validatedOutput = <ICustomer> this.validateOutput(authCustomerPayload, ValidationTypes.SINGLE_ATTRIBUTES);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    }

    /**
     * Gets a customer by Email.
     *
     * @param body - The request body containing email.
     * @param options - The query options.
     * @param shouldThrow - A flag to determine if an error should be thrown if the customer is not found.
     * @returns The customer with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer retrieval fails.
     */
    public async fetchByEmail(body: {}, shouldThrow: boolean = true, options: FindOptions = {}): Promise<ICustomer>
    {
        const validation: ValidationResult = CustomerDataValidator.validateGetCustomerByEmailRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${validation.value.email}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.CUSTOMER);

        const cachedCustomer: ICustomer = await this.cacheUtils.get<ICustomer>(cacheKey);

        if (cachedCustomer)
        {
            return cachedCustomer;
        }

        let customer: Customer;

        try
        {
            customer = await Customer.findOne({ where: { email: validation.value.email }, ...options });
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

        const validatedOutput = <ICustomer> this.validateOutput(customer.toJSON<ICustomer>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    }

    /**
     * Gets a customer by Google ID.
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

        const cacheKey: string = this.cacheUtils.hashCacheKey(validation.value.google_id, CacheKeys.CUSTOMER);

        const cachedCustomer: ICustomer = await this.cacheUtils.get<ICustomer>(cacheKey);

        if (cachedCustomer)
        {
            return cachedCustomer;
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

        const validatedOutput = <ICustomer> this.validateOutput(customer.toJSON<ICustomer>());

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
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
            defaultSortBy: "created_at",
            searchFields: [
                "first_name",
                "last_name",
                "email",
            ]
        });

        const successStatuses: OnboardingStatuses[] = [
            OnboardingStatuses.SUCCESS,
            OnboardingStatuses.PAYMENT_CREATED,
            OnboardingStatuses.PAYMENT_METHOD_ATTACHED
        ];

        const where: WhereOptions<ICustomer> = { ...filters };

        const onboardingStatus: string = filters["onboarding_status"];

        if (onboardingStatus === OnboardingStatuses.PENDING)
        {
            delete where["onboarding_status"];

            where["onboarding_status"] = {
                [Op.notIn]: successStatuses
            };
        }

        if (!onboardingStatus)
        {
            where["onboarding_status"] = {
                [Op.in]: successStatuses
            };
        }

        try
        {
            const customers: IPaginatedResult<ICustomer> = await PaginationUtils.paginate<Customer, ICustomer>(Customer, paginationParams, {
                where,
                include: { model: Company, attributes: ["name"] },
                ...options
            });

            return this.validateOutput(customers, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL) as IPaginatedResult<ICustomer>;
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customers with error: ${error.message}`);
        }
    }

    /**
     * Resend onboarding email to the customer.
     *
     * @param body - The request body containing customer ID.
     * @param options - The query options.
     * @throws ServerError if customer retrieval fails.
     */
    public async resendOnboardingEmail(body: Partial<IById>, options: FindOptions = {}): Promise<ICustomer>
    {
        const { id } = body;

        let customer: ICustomer;

        try
        {
            customer = await this.fetchById({ id }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, error.message);
        }

        const access_token: string = AuthenticationService.generateJWT(
            { login_type: LoginTypes.CUSTOMER_LOGIN },
            {
                subject: customer.customer_id,
                expiresIn: Constants.DEFAULT_JWT_EXPIRATION
            },
            customer.password
        );

        const { queues } = RabbitConfig;

        const onboardCustomerData = {
            from: process.env.FROM_MAIL,
            to: customer.email,
            subject: SendGridTemplates[Actions.ONBOARD_CUSTOMER].subject,
            data: {
                action: Actions.ONBOARD_CUSTOMER,
                customer_id: customer.customer_id,
                first_name: customer.first_name,
                last_name: customer.last_name,
                access_token: access_token
            }
        };

        logger.info(onboardCustomerData, "ResendEmail: Onboard customer data");

        await RabbitManager.getInstance().publish(onboardCustomerData,
            queues.notificationCommand.exchange,
            queues.notificationCommand.bindingKey
        );

        return customer;
    }

    /**
     * Builds self-onboarding URL.
     * @param body
     * @returns The self-onboarding URL.
     * @throws ServerError if self-onboarding URL generation fails.
     * @throws ValidationError if output validation fails.
     */
    public async buildSelfOnboardingURL(body: Partial<IAdversusPayload>): Promise<IAdversusResponse>
    {
        logger.info(body, "Building self-onboarding URL Params");
        let self_onboarding_url: string;

        try
        {
            const baseURL: string = process.env.SELF_ONBOARDING_HOST || Config.getInstance().commonConfig.self_onboarding_host;
            const periods: IPeriod[] = PaymentUtils.reconstructPeriods(body);

            const price: IPrice = <IPrice> await StripeServiceImpl.getInstance().getPrice({
                id: body.price_id,
                stripe_account: body.stripe_account
            });

            const params: Partial<IAdversusPayload> = {
                gender: body.gender,
                title: body.title,
                stripe_client_secret: body.stripe_client_secret,
                first_name: body.first_name,
                last_name: body.last_name,
                phone_number: body.phone_number,
                landline_number: body.landline_number,
                email: body.email,
                customer_call_date: body.customer_call_date,
                contract_start_date: body.start_date,
                customer_country: body.country,
                customer_address: body.street,
                customer_vat: body.vat_number,
                customer_zip: body.postcode,
                start_date: body.start_date,
                customer_city: body.city,
                customer_name: `${body.first_name} ${body.last_name}`,
                esign_template_id: body.esign_template_id,
                quantity: body.location_count,
                location_count: body.location_count,
                source_of_client: body.source_of_client,
                stripe_account: body.stripe_account,
                responsible_sales_agent: body.responsible_sales_agent,
                business_goals: body.business_goals,
                lead_id: body.lead_id,
                company_name: body.company_name,
                website: body.website,
                nature_of_business: body.nature_of_business,
                size: body.size,
                street: body.street,
                city: body.city,
                country: body.country,
                postcode: body.postcode,
                vat_number: body.vat_number,
                social_contribution_fee: body.social_contribution_fee,
                licence_billing_cycle: body.licence_billing_cycle,
                duration: body.duration,
                licence_fee: body.licence_fee,
                one_off_price: price.unit_amount / 100,
                period: periods[0].period,
                amount: periods[0].amount
            };

            const validParams: Record<string, any> = FilterUtils.filterValidObjectValues(params);

            const paymentData: ICreatePayment = {
                customer_id: null,
                company_id: null,
                stripe_account: body.stripe_account,
                name: body.company_name,
                first_name: body.first_name,
                last_name: body.last_name,
                phone: body.phone_number,
                email: body.email,
                one_off_price_id: body.one_off_price_id,
                annual_price_id: body.annual_price_id,
                subscription: {
                    duration: body.duration,
                    start_date: new Date(body.start_date).getTime(),
                    trial_duration: body.trial_duration,
                    licence_fee: body.licence_fee,
                    currency: body.currency,
                    price_id: body.price_id,
                    social_contribution_fee: body.social_contribution_fee,
                    licence_billing_cycle: body.licence_billing_cycle
                },
                billing: {
                    street: body.street,
                    city: body.city,
                    country: body.country,
                    postcode: body.postcode,
                    vat_number: body.vat_number
                },
                locationsCount: 1,
                periods
            };

            const checkoutSession: ICheckoutSession = await StripeServiceSelfImpl.getInstance().createStripeCheckoutSession(paymentData) as ICheckoutSession;

            validParams.stripe_key = checkoutSession.client_secret;
            const queryParams: string = new URLSearchParams(validParams).toString();

            self_onboarding_url = `${baseURL}?${queryParams}`;
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to generate self-onboarding URL with error: ${error.message}`);
        }

        const validation: ValidationResult = CustomerDataValidator.validateOnboardingURLOutput({ self_onboarding_url });

        if (validation.error)
        {
            const errMessage: string = `Failed to generate self-onboarding URL with error: ${validation.error.message}`;
            logger.error(errMessage);
            throw new ValidationError(ValidationError.OUTPUT, errMessage);
        }

        return <IAdversusResponse>validation.value;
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
            [ValidationTypes.ATTRIBUTES]: CustomerDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: CustomerDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](customer);

        if (outputValidation.error)
        {
            logger.error(`CustomerService: Output validation error: ${outputValidation.error.message}`);
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }

    /**
     * Create company and associated entities (locations, billings, subscriptions).
     *
     * @param companyData - The company data.
     * @param customerId - The customer ID.
     * @param stripeAccount - The stripe account.
     * @param transaction - The transaction to use.
     * @param service_data - The service data.
     */
    private async createAssociations(companyData: ICompanyOnboarding, customerId: string, stripeAccount: string, transaction: Transaction, service_data: IServiceData): Promise<ICreatePaymentCompanyData>
    {
        let company: ICompany;

        try
        {
            company = await CompanyServiceImpl.getInstance().create({
                ...companyData,
                customer_id: customerId,
                stripe_account: stripeAccount,
                subscription: {
                    ...companyData.subscription,
                    customer_id: customerId
                },
                billing: { ...companyData.billing, customer_id: customerId }
            }, {
                include: [
                    Billing,
                    Subscription
                ], transaction
            });
        }
        catch (err)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company: ${err.message}`);
        }

        let locations: ILocation[];

        try
        {
            locations = await this.bulkCreateLocationsWithAssociations(companyData, company.company_id, customerId, transaction, service_data);
        }
        catch (err)
        {
            throw err;
        }

        company.subscription.periods = companyData.subscription.periods;

        return { company, locations };
    }

    /**
     * Create company and associated entities
     * (locations, billings, subscriptions) for self-onboarded customer.
     *
     * @param companyData - The company data.
     * @param customerId - The customer ID.
     * @param stripeAccount - The stripe account.
     * @param transaction - The transaction to use.
     */
    private async createAssociationsSelf(companyData: ICompanyOnboarding, customerId: string, stripeAccount: string, transaction: Transaction): Promise<ICompany>
    {
        try
        {
            return await CompanyServiceImpl.getInstance().createSelf({
                ...companyData,
                customer_id: customerId,
                stripe_account: stripeAccount
            }, { transaction });
        }
        catch (err)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company: ${err.message}`);
        }
    }

    /**
     * Bulk create locations with associated entities (subscription, shipping).
     *
     * @param companyData - The company data.
     * @param companyId - The company ID.
     * @param customerId - The customer ID.
     * @param transaction - The transaction.
     * @param service_data - The service data.
     * @private
     */
    private async bulkCreateLocationsWithAssociations(companyData: ICompanyOnboarding, companyId: string, customerId: string, transaction: Transaction, service_data: IServiceData): Promise<ILocation[]>
    {
        const locations: ILocation[] = companyData.locations.map((location: ISpot) => ({
            ...location,
            shipping: location.same_as_billing
                ? companyData.billing
                : location.startup_box === false
                    ? {
                        street: null,
                        city: null,
                        country: null,
                        postcode: null
                    } : location.shipping,
            company_id: companyId,
            customer_id: customerId
        }));

        const plainLocations: ILocation[] = await LocationServiceImpl.getInstance().create({
            locations,
            customer_id: customerId,
            company_id: companyId
        }, { transaction }, true);

        if (process.env.IS_FULFILLMENT_ENABLED === "true")
        {
            const partner: IPartner = await PartnerServiceImpl.getInstance().fetchById({
                id: process.env.PARTNER_ID
            }, { transaction });

            if (!partner)
            {
                throw new BadRequestError(BadRequestError.INVALID_REQUEST, `No partner found for company ${companyId}`);
            }

            const itemIds: string[] = [
                process.env.ITEM_ID_1,
                process.env.ITEM_ID_2,
                process.env.ITEM_ID_3
            ];

            const items: IPaginatedResult<IItem> = await ItemServiceImpl.getInstance().fetchAll({ limit: itemIds.length }, {
                where: {
                    item_id: { [Op.in]: itemIds }
                }, transaction
            });

            const itemsData: Partial<IItem>[] = items.data.map((item: IItem): Partial<IItem> => ({
                item_id: item.item_id,
                order_quantity: item.batch_quantity || item.min_order_quantity,
                batch_size: item.batch_size
            }));

            const placeIdToStartupBox: Map<string, boolean> = new Map();

            for (const location of companyData.locations)
            {
                placeIdToStartupBox.set(location.place_id, location.startup_box);
            }

            for (const location of plainLocations)
            {
                const startupBox: boolean = placeIdToStartupBox.get(location.place_id);

                if (startupBox)
                {
                    await CustomerOrderServiceImpl.getInstance().create({
                        status: CustomerOrderStatus.NEW,
                        customer_id: customerId,
                        company_id: companyId,
                        location_id: location.location_id,
                        partner_id: partner?.partner_id,
                        priority: DateUtils.calculatePriority(companyData.subscription.start_date),
                        items: itemsData
                    }, { transaction }, service_data);
                }
            }
        }

        return plainLocations;
    }

    /**
     * Creates a subscription for the customer.
     *
     * @param customer - The customer.
     * @param createPaymentCompanyData - The payment company data.
     * @param transaction - The transaction to use.
     * @throws ServerError if subscription creation fails
     * @private
     */
    private async createSubscription(customer: ICustomer, createPaymentCompanyData: ICreatePaymentCompanyData[], transaction: Transaction): Promise<void>
    {
        try
        {
            const data: ICreatePayment[] = createPaymentCompanyData.map((data: ICreatePaymentCompanyData): ICreatePayment =>
            {
                return {
                    company_id: data.company.company_id,
                    customer_id: customer.customer_id,
                    stripe_customer_id: data.company.stripe_customer_id,
                    stripe_account: customer.stripe_account,
                    name: data.company.name,
                    first_name: customer.first_name,
                    last_name: customer.last_name,
                    phone: customer.phone_number,
                    email: customer.email,
                    subscription: data.company.subscription,
                    periods: data.company.subscription.periods,
                    billing: data.company.billing,
                    locations: data.locations.map((location: ILocation): Partial<ILocation> => ({ startup_box: location.startup_box })),
                    locationsCount: data.locations.length
                };
            });

            await this.stripeService.createOrUpdateCompanySubscription(data, transaction);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create subscription with error: ${error.message}`);
        }
    }

    /**
     * Publishes events for the customer and its locations.
     *
     * @param customer - The customer.
     * @throws ServerError if publishing fails
     * @private
     */
    private async publishEvents(customer: ICustomer): Promise<void>
    {
        try
        {
            await this.publishCustomerOnboardedEvent(customer);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to publish events: ${error.message}`);
        }
    }

    /**
     * Publishes events for the customer onboarded.
     *
     * @param customer - The customer.
     * @throws ServerError if publishing fails
     * @private
     */
    private async publishCustomerOnboardedEvent(customer: ICustomer): Promise<void>
    {
        const { queues } = RabbitConfig;

        try
        {
            const access_token: string = AuthenticationService.generateJWT({ login_type: LoginTypes.CUSTOMER_LOGIN }, {
                subject: customer.customer_id,
                expiresIn: Constants.DEFAULT_JWT_EXPIRATION
            }, customer.password);

            const onboardCustomerData = {
                from: process.env.FROM_MAIL,
                to: customer.email,
                subject: SendGridTemplates[Actions.ONBOARD_CUSTOMER].subject,
                data: {
                    action: Actions.ONBOARD_CUSTOMER,
                    customer_id: customer.customer_id,
                    first_name: customer.first_name,
                    last_name: customer.last_name,
                    access_token: access_token
                }
            };
            logger.info(onboardCustomerData, "Onboard customer data");

            await RabbitManager.getInstance().publish(onboardCustomerData,
                queues.notificationCommand.exchange,
                queues.notificationCommand.bindingKey
            );
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to publish customer onboarded event: ${error.message}`);
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
