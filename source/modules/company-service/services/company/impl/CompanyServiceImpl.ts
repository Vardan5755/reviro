import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import {IById, IDeleteBody, IOldestDate} from "@common/io/ICustomService";
import Billing from "@config/db/models/Billing";
import Company from "@config/db/models/Company";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import Subscription from "@config/db/models/Subscription";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { CompanyService } from "@modules/company-service/services/company/CompanyService";
import { CompanyDataValidator } from "@modules/company-service/services/company/validator/CompanyDataValidator";
import { ICompany } from "@modules/company-service/services/io/ICompany";
import { IBilling } from "@modules/payment-service/services/io/IBilling";
import { ISubscription } from "@modules/payment-service/services/io/ISubscription";
import { FileUtils } from "@utils/image/FileUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Includeable } from "sequelize";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { CacheKeys } from "@common/io/enum/CacheKeys";
import { OptionsUtils } from "@utils/db/OptionsUtils";
import Review from "@config/db/models/Review";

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
     * Redis cache utility instance.
     * @private
     */
    private cacheUtils: RedisCacheUtils;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @param cacheUtils - The Redis service instance.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void, cacheUtils: RedisCacheUtils)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyBaseRouter.getInstance() instead of new.");
        }

        this.cacheUtils = cacheUtils;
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
            CompanyServiceImpl.instance = new CompanyServiceImpl(Enforce, RedisCacheUtils.getInstance());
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
                options.include = [{ model: Billing, as: "billing" }];
            }

            const { customer_id, ...validData } = body;

            const companyData: Partial<ICompany> = {
                customer_id,
                ...validData,
                billing: {
                    customer_id,
                    ...validData.billing
                }
            };

            company = await Company.create(companyData, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.COMPANY);

        return <ICompany> this.validateOutput(company.toJSON<ICompany>());
    };

    /**
     *  Creates a new company self.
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

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.COMPANY);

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
            await FileUtils.deleteImage(company.image);
            await company.destroy();
        }
        catch (error)
        {
            const errMessage: string = `Failed to delete company images with error:  ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.COMPANY);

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

        let companyToUpdate: Company;

        try
        {
            companyToUpdate = await Company.findByPk(id, {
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

        if (!companyToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with ID ${id} not found.`);
        }

        await this.updateAssociatedEntities(companyToUpdate, billing, subscription, updatedValues, options);

        await companyToUpdate.update(updatedValues, {
            returning: true,
            transaction: options.transaction
        });

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.COMPANY);

        return <ICompany> this.validateOutput(companyToUpdate.toJSON<ICompany>());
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

        const { company_id, ...updatedValues } = validation.value;

        let updatedCompany: Company;

        try
        {
            updatedCompany = await Company.findByPk(company_id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to add payment method with error:  ${error.message}`);
        }

        if (!updatedCompany)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company with stripe ID ${company_id} not found.`);
        }

        await updatedCompany.update(updatedValues, {
            returning: true,
            transaction: options.transaction
        });

        await this.cacheUtils.invalidateCacheByPrefixes(CacheKeys.COMPANY);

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

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.COMPANY);

        const cachedCompany: ICompany = await this.cacheUtils.get<ICompany>(cacheKey);

        if (cachedCompany)
        {
            return cachedCompany;
        }

        let company: Company;

        try
        {
            const mergedIncludes: Includeable[] = OptionsUtils.deduplicateIncludes([
                Billing,
                Subscription,
                CompanyMetrics,
                ...OptionsUtils.normalizeInclude(options.include)
            ]);

            company = await Company.findByPk(id, {
                ...options,
                include: mergedIncludes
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

        const validatedOutput = <ICompany> this.validateOutput(company.toJSON<ICompany>(), (options && (options && Object.keys(options).length)) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
    };

    /**
     * Gets a company by stripe ID.
     *
     * @param body - The request body containing stripe ID.
     * @param options - The options for the query.
     * @param shouldThrow - Whether to throw an error if the company is not found.
     * @returns The company with the specified stripe ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company retrieval fails.
     */
    public async fetchByStripeId(body: Partial<IById>, options: FindOptions = {}, shouldThrow: boolean = true): Promise<ICompany>
    {
        const validation: ValidationResult = CompanyDataValidator.validateFetchByStripeId(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { stripe_customer_id } = validation.value;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${stripe_customer_id}:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.COMPANY);

        const cachedCompany: ICompany = await this.cacheUtils.get<ICompany>(cacheKey);

        if (cachedCompany)
        {
            return cachedCompany;
        }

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
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Company with stripe ID ${stripe_customer_id} not found.`);
            }

            return null;
        }

        const validatedOutput = <ICompany> this.validateOutput(company.toJSON<ICompany>(), (options && (options && Object.keys(options).length)) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);

        await this.cacheUtils.put(cacheKey, validatedOutput);

        return validatedOutput;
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
                    Billing,
                    Subscription,
                    CompanyMetrics
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all companies with error:  ${error.message}`);
        }

        return <IPaginatedResult<ICompany>> this.validateOutput(companies, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };


    /**
     * Gets a customer the oldest review by customer ID.
     *
     * @param body - The request body containing location ID.
     * @param options - The options for the query.
     * @returns The location with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if location retrieval fails.
     */

    public async fetchOldestReviewDateByCustomerId(body: Partial<IById>, options: FindOptions = {}): Promise<IOldestDate>
    {
        const { id } = body;

        const cacheKey: string = this.cacheUtils.hashCacheKey(`${id}:oldest-company-review-date:options=${this.cacheUtils.serializeCacheKeyOptions(options)}`, CacheKeys.CUSTOMER);

        const cachedDate: IOldestDate = await this.cacheUtils.get(cacheKey);

        if (cachedDate)
        {
            return cachedDate;
        }

        let timestamp: number;
        let companyIds: string[]
        try
        {
            const companies: Company[] = await Company.findAll({
                where: { customer_id: id },
                attributes: ['company_id'],
                raw: true,
            });

            companyIds = companies.map(company => company.company_id);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to fetch companies: ${error.message}`);
        }

        if (companyIds.length === 0)
        {
            throw new ServerError(ServerError.NOT_FOUND, `No companies found for customer id ${id}`);
        }

        try
        {
            timestamp = await Review.min('time', {
                where: { company_id: companyIds },
                ...options,
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to fetch oldest review date: ${error.message}`);
        }

        if (!timestamp)
        {
            throw new ServerError(ServerError.NOT_FOUND, `No reviews found for customer id ${id}`);
        }

        await this.cacheUtils.put(cacheKey, { timestamp });

        return { timestamp };
    }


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
     * @param companyToUpdate - The updated company.
     * @param billing - The billing data.
     * @param subscription - The subscription data.
     * @param updatedValues - The updated values.
     * @param options - The options for the query.
     * @throws ServerError if update fails.
     */
    private async updateAssociatedEntities(companyToUpdate: Company, billing: IBilling, subscription: ISubscription, updatedValues: Partial<ICompany>, options: FindOptions): Promise<void>
    {
        try
        {
            if (billing)
            {
                if (companyToUpdate.billing)
                {
                    await companyToUpdate.billing.update(billing, { transaction: options.transaction });
                }
                else
                {
                    await companyToUpdate.$create("billing", {
                        company_id: companyToUpdate.company_id,
                        customer_id: companyToUpdate.customer_id,
                        ...billing
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (subscription)
            {
                if (companyToUpdate.subscription)
                {
                    await companyToUpdate.subscription.update(subscription, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
                else
                {
                    await companyToUpdate.$create("subscription", {
                        company_id: companyToUpdate.company_id,
                        customer_id: companyToUpdate.customer_id,
                        ...subscription
                    }, {
                        transaction: options.transaction,
                        returning: true
                    });
                }
            }

            if (subscription || billing)
            {
                await companyToUpdate.reload({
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

        if (Object.keys(updatedValues).includes("image"))
        {
            await FileUtils.deleteImage(companyToUpdate.image);
        }
    }
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
