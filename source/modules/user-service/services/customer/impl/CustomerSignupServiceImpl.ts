import { Constants } from "@common/io/Constants";
import { LoginTypes } from "@common/io/enum/LoginTypes";
import Billing from "@config/db/models/Billing";
import Customer from "@config/db/models/Customer";
import Subscription from "@config/db/models/Subscription";
import { PostgresManager } from "@config/db/PostgresManager";
import { SendGridTemplates } from "@config/messaging/email/io/ISendGridTemplates";
import { RabbitConfig } from "@config/rabbit/RabbitConfig";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ResourceTypes } from "@errors/io/ErrorInfo";
import { ServerError } from "@errors/ServerError";
import { AuthenticationService } from "@modules/auth-service/authorization/verify/jwt/AuthenticationService";
import { CompanyServiceImpl } from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import { LocationServiceImpl } from "@modules/location-service/services/location/impl/LocationServiceImpl";
import { Actions } from "@modules/notification-service/messaging/rabbit/io/Actions";
import { ICreatePaymentCompanyData } from "@modules/notification-service/messaging/rabbit/io/IBaseEvent";
import { ReviewServiceImpl } from "@modules/review-service/services/impl/ReviewServiceImpl";
import { CustomerSignupService } from "@modules/user-service/services/customer/CustomerSignupService";
import {
    ICompanyOnboarding,
    ICustomer,
    ICustomerOnboarding,
    ISpot,
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import { createLogger } from "@utils/logger/Log";
import { IPasswordPayload } from "@utils/password/io/IPasswordPayload";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import dotenv from "dotenv";
import pino from "pino";
import { Transaction } from "sequelize";
import process from "node:process";
import { CustomerService } from "@modules/user-service/services/customer/CustomerService";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { ICheckoutSession } from "@modules/payment-service/services/stripe/io/IStripe";
import { StripeServiceSignupImpl } from "@modules/payment-service/services/stripe/impl/StripeServiceSignupImpl";
import { TransactionUtils } from "@utils/db/TransactionUtils";
import { IGenerateTemplateGroup } from "@modules/location-service/services/template/generator/io/IGenerator";
import { TemplateServiceImpl } from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import { ValidationError } from "@errors/ValidationError";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing customers.
 */
export class CustomerSignupServiceImpl implements CustomerSignupService
{
    /**
     * Singleton instance of CustomerRouter.
     */
    private static instance: CustomerSignupService;

    /**
     * CustomerService instance for managing customer-related operations.
     */
    private readonly customerService: CustomerService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param customerService - Instance of CustomerService for managing customer-related operations.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, customerService: CustomerService)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerRouter.getInstance() instead of new.");
        }

        this.customerService = customerService;
    }

    /**
     * Gets the singleton instance of CustomerRouter.
     *
     * @returns The singleton instance of CustomerRouter.
     */
    public static getInstance(): CustomerSignupService
    {
        if (!CustomerSignupServiceImpl.instance)
        {
            CustomerSignupServiceImpl.instance = new CustomerSignupServiceImpl(Enforce, CustomerServiceImpl.getInstance());
        }

        return CustomerSignupServiceImpl.instance;
    }

    /**
     * Onboard a new customer.
     *
     * @param customerOnboarding - The request body containing customer data.
     * @returns The created customer.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer creation fails.
     */
    public async signup(customerOnboarding: ICustomerOnboarding): Promise<ICustomer>
    {
        await this.cleanupIncompleteCustomer(customerOnboarding.customer.email);

        const transaction: Transaction = await PostgresManager.getInstance().sequelize.transaction();

        let customer: ICustomer;

        try
        {
            const password: IPasswordPayload = await PasswordUtils.generatePassword();

            customer = await this.customerService.create({
                first_name: customerOnboarding.customer.first_name || null,
                last_name: customerOnboarding.customer.last_name || null,
                customer_call_date: customerOnboarding.customer.customer_call_date || null,
                email: customerOnboarding.customer.email,
                image: customerOnboarding.customer.image || null,
                phone_number: customerOnboarding.customer.phone_number,
                onboarding_status: OnboardingStatuses.CREATED,
                is_self_onboarded: true,
                must_change_password: true,
                password: password.hashedPassword,
                gender: customerOnboarding.customer.gender || null,
                title: customerOnboarding.customer.title || null,
                landline_number: customerOnboarding.customer.landline_number || null,
                source_of_client: customerOnboarding.customer.source_of_client || null,
                stripe_account: customerOnboarding.customer.stripe_account,
                responsible_sales_agent: customerOnboarding.customer.responsible_sales_agent || null,
                business_goals: customerOnboarding.customer.business_goals || null,
                lead_id: customerOnboarding.customer.lead_id || null
            }, { transaction }, false);
        }
        catch (error)
        {
            await transaction.rollback();
            throw error;
        }

        try
        {
            const createPaymentCompanyData: ICreatePaymentCompanyData[] =
                await Promise.all(
                    customerOnboarding.companies.map((companyData: ICompanyOnboarding): Promise<ICreatePaymentCompanyData> =>
                        this.createAssociations(companyData, customer.customer_id, customer.stripe_account, transaction))
                );

            const data: ICreatePaymentCompanyData = createPaymentCompanyData[0];

            const checkoutSession: ICheckoutSession = await StripeServiceSignupImpl.getInstance().createSignupCheckoutSession({
                company_id: data.company.company_id,
                customer_id: customer.customer_id,
                stripe_customer_id: data.company.stripe_customer_id,
                stripe_account: customer.stripe_account,
                phone: customer.phone_number,
                email: customer.email,
                subscription: data.company.subscription,
                price_id: data.company.subscription.price_id
            }, transaction) as ICheckoutSession;

            await transaction.commit();

            const locations: ILocation[] = createPaymentCompanyData.flatMap((companyData: ICreatePaymentCompanyData): ILocation[] => companyData.locations);

            await Promise.all(locations.map(
                async (location: ILocation): Promise<IGenerateTemplateGroup> =>
                    TemplateServiceImpl.getInstance().fetchByLocationId({ location_id: location.location_id })
            ));

            await ReviewServiceImpl.getInstance().initiateFetchReviewsJob(locations);

            return { ...customer, stripe_key: checkoutSession.client_secret };
        }
        catch (err)
        {
            logger.error(`Signup: Failed to create company or its associations: ${err.message}`);
            throw err;
        }
        finally
        {
            if (!TransactionUtils.isTransactionCommited(transaction))
            {
                await transaction.rollback();
            }
        }
    }

    /**
     * Cleans up incomplete customer data.
     *
     * @param email - The email of the customer to clean up.
     * @throws ValidationError if the customer already exists with a different status.
     */
    private async cleanupIncompleteCustomer(email: string): Promise<void>
    {
        const existingCustomer: Customer = await Customer.findOne({ where: { email } });

        if (!existingCustomer)
        {
            return;
        }

        if (existingCustomer.onboarding_status !== OnboardingStatuses.INCOMPLETE)
        {
            throw new ValidationError(
                ValidationError.DUPLICATE_ENTRY,
                `Customer with email ${email} already exists.`,
                ["email"],
                { resource: ResourceTypes.CUSTOMER, conflicts: [email] }
            );
        }

        await this.customerService.delete({ id: existingCustomer.customer_id });
    }

    /**
     * Create company and associated entities (locations, billings, subscriptions).
     *
     * @param companyData - The company data.
     * @param customerId - The customer ID.
     * @param stripeAccount - The stripe account.
     * @param transaction - The transaction to use.
     */
    private async createAssociations(companyData: ICompanyOnboarding, customerId: string, stripeAccount: string, transaction: Transaction): Promise<ICreatePaymentCompanyData>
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
            locations = await this.bulkCreateLocationsWithAssociations(companyData, company.company_id, customerId, transaction);
        }
        catch (err)
        {
            throw err;
        }

        company.subscription.periods = companyData.subscription.periods;

        return { company, locations };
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
    private async bulkCreateLocationsWithAssociations(companyData: ICompanyOnboarding, companyId: string, customerId: string, transaction: Transaction): Promise<ILocation[]>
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

        return await LocationServiceImpl.getInstance().create({
            locations,
            customer_id: customerId,
            company_id: companyId
        }, { transaction }, true);
    }

    /**
     * Publishes events for the customer signed up.
     *
     * @param customer - The customer.
     * @throws ServerError if publishing fails
     * @private
     */
    public async publishCustomerSignedEvent(customer: ICustomer): Promise<void>
    {
        const { queues } = RabbitConfig;

        try
        {
            const access_token: string = AuthenticationService.generateJWT({ login_type: LoginTypes.CUSTOMER_LOGIN }, {
                subject: customer.customer_id,
                expiresIn: Constants.DEFAULT_JWT_EXPIRATION
            }, customer.password);

            const customerSignupData = {
                from: process.env.FROM_MAIL,
                to: customer.email,
                subject: SendGridTemplates[Actions.CUSTOMER_SIGN_UP].subject,
                data: {
                    action: Actions.CUSTOMER_SIGN_UP,
                    customer_id: customer.customer_id,
                    first_name: customer.first_name,
                    last_name: customer.last_name,
                    access_token: access_token
                }
            };

            logger.info(customerSignupData, "Signup customer data");

            await RabbitManager.getInstance().publish(customerSignupData,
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
