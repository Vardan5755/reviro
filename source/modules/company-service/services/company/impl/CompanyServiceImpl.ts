import { IById, IDeleteBody } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/ResponseTypes";
import Billing from "@config/db/models/Billing";
import Company from "@config/db/models/Company";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import Subscription from "@config/db/models/Subscription";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    CompanyService
} from "@modules/company-service/services/company/CompanyService";
import {
    CompanyDataValidator
} from "@modules/company-service/services/company/validator/CompanyDataValidator";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import {
    ISubscription
} from "@modules/payment-service/services/io/ISubscription";
import { ImageUtils } from "@utils/image/ImageUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing companies.
 */
export class CompanyServiceImpl implements CompanyService
{
    /**
     * Singleton instance of CompanyService.
     * @private
     */
    private static instance: CompanyService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyBaseRouter.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CompanyService.
     *
     * @returns The singleton instance of CompanyService.
     */
    public static getInstance(): CompanyService
    {
        if (!CompanyServiceImpl.instance)
        {
            CompanyServiceImpl.instance = new CompanyServiceImpl(Enforce);
        }

        return CompanyServiceImpl.instance;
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
    public async create(body: Partial<ICompany>, options: FindOptions = {}): Promise<ICompany>
    {
        let company: Company;

        try
        {
            if (!options.include || !Object.keys(options.include).length)
            {
                options.include = [
                    { model: Billing, as: "billing" },
                    { model: Subscription, as: "subscription" }
                ];
            }

            const { customer_id, ...validData } = body;

            const companyData: Partial<ICompany> = {
                customer_id,
                ...validData,
                billing: {
                    customer_id,
                    ...validData.billing
                },
                subscription: {
                    customer_id,
                    ...validData.subscription
                }
            };

            company = await Company.create(companyData, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompany> this.validateOutput(company.toJSON<ICompany>());
    };

    /** Creates a new company self.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The created company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company creation fails.
     */
    public async createSelf(body: Partial<ICompany>, options: FindOptions = {}): Promise<ICompany>
    {
        let company: Company;

        try
        {
            company = await Company.create(body, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to self create company with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompany> this.validateOutput(company.toJSON<ICompany>());
    };

    /**
     * Deletes a company by ID.
     *
     * @param body - The request body containing company ID.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company deletion fails.
     */
    public async delete(body: Partial<IById>): Promise<IDeleteBody>
    {
        const { id } = body;
        let company: Company;

        try
        {
            company = await Company.findByPk(id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete company with error:  ${error.message}`);
        }

        if (!company)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with ID ${id} not found.`);
        }

        try
        {
            await ImageUtils.deleteImage(company.image);
            await company.destroy({ force: true });
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete company images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        return { id };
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
    public async update(body: Partial<ICompany>, options: FindOptions = {}): Promise<ICompany>
    {
        const { id, billing, subscription, ...updatedValues } = body;

        let updatedCompany: Company;

        try
        {
            updatedCompany = await Company.findByPk(id, {
                ...options,
                include: [
                    CompanyMetrics,
                    Billing,
                    Subscription
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update company with error:  ${error.message}`);
        }

        if (!updatedCompany)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with ID ${id} not found.`);
        }

        await this.updateAssociatedEntities(updatedCompany, billing, subscription, updatedValues, options);

        await updatedCompany.update(updatedValues, {
            returning: true,
            transaction: options.transaction
        });

        return <ICompany> this.validateOutput(updatedCompany.toJSON<ICompany>());
    }

    /**
     * Adds a payment method to a company.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The updated company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company update fails.
     */
    public async addPaymentMethod(body: Partial<ICompany>, options: FindOptions = {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateAddPaymentMethod(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { stripe_customer_id, ...updatedValues } = validation.value;

        let updatedCompany: Company;

        try
        {
            updatedCompany = await Company.findOne({
                where: { stripe_customer_id },
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to add payment method with error:  ${error.message}`);
        }

        if (!updatedCompany)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with stripe ID ${stripe_customer_id} not found.`);
        }

        await updatedCompany.update(updatedValues, {
            returning: true,
            transaction: options.transaction
        });

        return <ICompany> this.validateOutput(updatedCompany.toJSON<ICompany>());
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
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<ICompany>
    {
        const { id } = body;

        let company: Company;

        try
        {
            company = await Company.findByPk(id, {
                ...options,
                include: [
                    Billing,
                    Subscription,
                    CompanyMetrics
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get company by id with error:  ${error.message}`);
        }

        if (!company)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find company with ${id} `);
        }

        return <ICompany> this.validateOutput(company.toJSON<ICompany>(), Object.keys(options).length ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
    };

    /**
     * Gets a company by stripe ID.
     *
     * @param body - The request body containing stripe ID.
     * @param options - The options for the query.
     * @returns The company with the specified stripe ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchByStripeId(body: Partial<IById>, options: FindOptions = {}): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateFetchByStripeId(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { stripe_customer_id } = validation.value;

        let company: Company;

        try
        {
            company = await Company.findOne({
                where: { stripe_customer_id },
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to add payment method with error:  ${error.message}`);
        }

        if (!company)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with stripe ID ${stripe_customer_id} not found.`);
        }

        return <ICompany> this.validateOutput(company.toJSON<ICompany>(), Object.keys(options).length ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
    }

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

        let companies: IPaginatedResult<ICompany>;

        try
        {
            companies = await PaginationUtils.paginate<Company, ICompany>(Company, paginationParams, {
                where: filters, ...options,
                include: [
                    { model: Billing },
                    { model: Subscription },
                    { model: CompanyMetrics }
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
            [ValidationTypes.ATTRIBUTES]: CompanyDataValidator.outputAttributesArrayValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: CompanyDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](company);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    }

    /**
     * Function to update associated entities of a company.
     *
     * @param updatedCompany - The updated company.
     * @param billing - The billing data.
     * @param subscription - The subscription data.
     * @param updatedValues - The updated values.
     * @param options - The options for the query.
     * @throws ServerError if update fails.
     */
    private async updateAssociatedEntities(updatedCompany: Company, billing: IBilling, subscription: ISubscription, updatedValues: Partial<ICompany>, options: FindOptions): Promise<void>
    {
        try
        {
            if (billing)
            {
                if (updatedCompany.billing)
                {
                    await updatedCompany.billing.update(billing, { transaction: options.transaction });
                }
                else
                {
                    await updatedCompany.$create("billing", {
                        company_id: updatedCompany.company_id,
                        customer_id: updatedCompany.customer_id,
                        ...billing
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (subscription)
            {
                if (updatedCompany.subscription)
                {
                    await updatedCompany.subscription.update(subscription, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
                else
                {
                    await updatedCompany.$create("subscription", {
                        company_id: updatedCompany.company_id,
                        customer_id: updatedCompany.customer_id,
                        ...subscription
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (subscription || billing)
            {
                await updatedCompany.reload({
                    include: [
                        Billing,
                        Subscription
                    ],
                    transaction: options.transaction
                });
            }
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update company associated entities with error:  ${error.message}`);
        }

        if (updatedValues.image)
        {
            updatedValues.image = await ImageUtils.updateImage(updatedCompany.image, updatedValues.image);
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
