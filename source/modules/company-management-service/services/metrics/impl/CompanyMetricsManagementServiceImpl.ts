import { ValidationTypes } from "@common/io/ResponseTypes";
import Company from "@config/db/models/Company";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import Location from "@config/db/models/Location";
import Review from "@config/db/models/Review";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    ICompany
} from "@modules/company-management-service/services/io/ICompany";
import {
    IChartData,
    ICompanyMetrics
} from "@modules/company-management-service/services/io/IMetrics";
import {
    CompanyMetricsManagementService
} from "@modules/company-management-service/services/metrics/CompanyMetricsManagementService";
import {
    CompanyMetricsDataValidator
} from "@modules/company-management-service/services/metrics/validator/CompanyMetricsDataValidator";
import {
    ILocation
} from "@modules/location-management-service/services/io/ILocation";
import {
    IReview
} from "@modules/review-management-service/services/io/IReview";
import { RedisCacheUtils } from "@utils/cache/RedisCacheUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/io/IPagination";
import { ValidationResult } from "joi";
import pino from "pino";
import { FindOptions, Op } from "sequelize";

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing companies.
 */
export class CompanyMetricsManagementServiceImpl implements CompanyMetricsManagementService
{
    /**
     * Singleton instance of CompanyMetricsManagementService.
     * @private
     */
    private static instance: CompanyMetricsManagementService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CompanyMetricsManagementService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of CompanyMetricsManagementService.
     *
     * @returns The singleton instance of CompanyMetricsManagementService.
     */
    public static getInstance(): CompanyMetricsManagementService
    {
        if (!CompanyMetricsManagementServiceImpl.instance)
        {
            CompanyMetricsManagementServiceImpl.instance = new CompanyMetricsManagementServiceImpl(Enforce);
        }

        return CompanyMetricsManagementServiceImpl.instance;
    }

    /**
     * Creates a new company metrics.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The created company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company creation fails.
     */
    public async create(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateCreateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let companyMetrics: CompanyMetrics;

        try
        {
            companyMetrics = await CompanyMetrics.create({ ...validation.value }, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company metrics with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        return <ICompanyMetrics> this.validateOutput(companyMetrics.dataValues);
    };

    /**
     * Updates a company metrics.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The updated company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company update fails.
     */
    public async update(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { id, ...updatedValues } = validation.value;

        let updatedCompanyMetrics: CompanyMetrics;
        let updatedCount: number;

        try
        {
            [
                updatedCount,
                [updatedCompanyMetrics]
            ] = await CompanyMetrics.update(updatedValues, {
                where: { company_id: id },
                returning: true,
                individualHooks: true,
                ...options
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create company metrics with error:  ${error.message}`);
        }

        if (updatedCount === 0 && !updatedCompanyMetrics)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Company metrics with company ID ${id} not found.`);
        }

        return <ICompanyMetrics> this.validateOutput(updatedCompanyMetrics.dataValues);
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
    public async fetchById(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateFetchByIdRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }
        const { company_id } = validation.value;

        let companyMetrics: CompanyMetrics;

        try
        {
            companyMetrics = await CompanyMetrics.findOne({ where: { company_id }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get company metrics by company id with error:  ${error.message}`);
        }

        if (!companyMetrics)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Failed to find company metrics with company id ${company_id} `);
        }

        return <ICompanyMetrics> this.validateOutput(companyMetrics.dataValues);
    };

    /**
     * Calculates the metrics for a customer.
     *
     * @param params - The request parameters.
     * @param options - The options for the query.
     * @returns The companies.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company retrieval fails.
     */
    // TODO: Optimize this function later
    public async calculateCustomerMetrics(params: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateFetchCompanyMetricsForCustomer(params);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { customer_id, days } = validation.value;

        const isDaysFilterExists: boolean = !!days;
        const endDate: number = new Date().setHours(23, 59, 59, 999);
        const startDate: number = isDaysFilterExists ? endDate - days * 86400000 : undefined;

        const cacheKey = `customer_metrics:${customer_id}:${days || "all"}`;

        try
        {
            const cachedMetrics: ICompanyMetrics = await RedisCacheUtils.getInstance().get<ICompanyMetrics>(cacheKey);

            if (cachedMetrics)
            {
                return cachedMetrics;
            }

            const companies: Company[] = await Company.findAll({
                where: { customer_id },
                ...options,
                include: [
                    {
                        model: Location,
                        include: [
                            {
                                model: Review,
                                attributes: [
                                    "type",
                                    "time"
                                ],
                                where: startDate
                                    ? {
                                        time: {
                                            [Op.between]: [
                                                startDate,
                                                endDate
                                            ]
                                        }
                                    } : undefined
                            }
                        ]
                    },
                    {
                        model: CompanyMetrics,
                        where: startDate ? {
                            updated_at: {
                                [Op.between]: [
                                    startDate,
                                    endDate
                                ]
                            }
                        } : undefined
                    }
                ]
            });

            const calculatedMetrics: ICompanyMetrics = {
                total_reviews: 0,
                total_good: 0,
                total_bad: 0,
                total_subscription_amount: 0,
                chart_data: []
            };

            const dailyMetrics = new Map<number, {
                start: number;
                end: number;
                good: number;
                bad: number;
            }>();

            for (let day = startDate; day < endDate; day += 86400000)
            {
                const dayStart: number = new Date(day).setUTCHours(0, 0, 0, 0);
                const dayEnd: number = new Date(day).setUTCHours(23, 59, 59, 999);

                dailyMetrics.set(dayStart, {
                    start: dayStart,
                    end: dayEnd,
                    good: 0,
                    bad: 0
                });
            }

            companies.forEach((company: Company): void =>
            {
                const rowCompany: ICompany = company.toJSON<ICompany>();
                const companyMetrics: ICompanyMetrics = rowCompany.company_metrics;

                if (companyMetrics)
                {
                    calculatedMetrics.total_reviews += Number(companyMetrics.total_reviews || 0);
                    calculatedMetrics.total_good += Number(companyMetrics.total_good || 0);
                    calculatedMetrics.total_bad += Number(companyMetrics.total_bad || 0);
                    calculatedMetrics.total_subscription_amount += Number(companyMetrics.total_subscription_amount || 0);
                }

                isDaysFilterExists ? rowCompany.locations?.forEach((location: ILocation): void =>
                {
                    location.reviews?.forEach((review: IReview): void =>
                    {
                        const reviewTime: number = Number(review.time);

                        for (const [
                            , dayData
                        ] of dailyMetrics)
                        {
                            if (reviewTime >= dayData.start && reviewTime <= dayData.end)
                            {
                                if (review.type === "good")
                                {
                                    dayData.good++;
                                }
                                else if (review.type === "bad")
                                {
                                    dayData.bad++;
                                }
                                break;
                            }
                        }
                    });
                }) : undefined;
            });

            isDaysFilterExists ? calculatedMetrics.chart_data = Array.from(dailyMetrics.entries())
                .sort(([dateA], [dateB]): number => dateA - dateB)
                .map(([
                    timestamp,
                    data
                ]): IChartData => ({
                    timestamp,
                    good: data.good,
                    bad: data.bad
                })) : undefined;

            await RedisCacheUtils.getInstance().put(cacheKey, calculatedMetrics);

            return <ICompanyMetrics> this.validateOutput(calculatedMetrics);
        }
        catch (error)
        {
            const errorMessage = `Failed to calculate metrics for customer ${customer_id}. ${error.message}`;
            logger.error(errorMessage);
            throw new ServerError(ServerError.INTERNAL, errorMessage);
        }
    }

    /**
     * Updates or creates a company metrics.
     *
     * @param body - The request body containing company data.
     * @param options - The options for the query.
     * @returns The updated or created company.
     * @throws ValidationError if validation fails.
     * @throws ServerError if company update or creation fails.
     */
    public async updateOrCreate(body: {}, options: FindOptions = {}): Promise<ICompanyMetrics>
    {
        const validation: ValidationResult = CompanyMetricsDataValidator.validateUpdateRequestBody(body);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const { company_id, ...fieldsToUpdate } = validation.value;

        try
        {
            const existingMetrics: CompanyMetrics = await CompanyMetrics.findOne({ where: { company_id }, ...options });

            if (existingMetrics)
            {
                const updates: Partial<ICompanyMetrics> = this.prepareUpdates(existingMetrics, fieldsToUpdate);
                await existingMetrics.update(updates, options);

                return <ICompanyMetrics> this.validateOutput(existingMetrics.dataValues);
            }

            const newMetrics: CompanyMetrics = await CompanyMetrics.create({
                company_id, ...fieldsToUpdate,
                updated_at: Date.now()
            }, options);

            return <ICompanyMetrics> this.validateOutput(newMetrics.dataValues);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update or create company metrics: ${error.message}`);
        }
    }

    /**
     * Prepares updates for a company metrics.
     *
     * @param existingMetrics - The existing company metrics.
     * @param fieldsToUpdate - The fields to update.
     * @returns The updates to apply.
     */
    private prepareUpdates(existingMetrics: CompanyMetrics, fieldsToUpdate: Partial<ICompanyMetrics>): Partial<ICompanyMetrics>
    {
        const updates: Partial<ICompanyMetrics> = { updated_at: Date.now() };

        for (const [
            key,
            value
        ] of Object.entries(fieldsToUpdate))
        {
            if (value !== undefined && key in existingMetrics)
            {
                if (key === "rating")
                {
                    updates[key] = Number(value);
                }
                else
                {
                    updates[key] = Number(existingMetrics[key]) + Number(value);
                }
            }
        }

        return updates;
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param company - The company to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(company: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ICompanyMetrics | ICompanyMetrics[] | IPaginatedResult<ICompanyMetrics>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: CompanyMetricsDataValidator.outputValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](company);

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
