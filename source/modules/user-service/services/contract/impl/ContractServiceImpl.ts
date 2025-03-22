import { Constants } from "@common/io/Constants";
import { IById } from "@common/io/ICustomService";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { AxiosManager } from "@config/axios/AxiosManager";
import { IAxiosResponse } from "@config/axios/io/IAxiosResponse";
import Contract from "@config/db/models/Contract";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    ContractService
} from "@modules/user-service/services/contract/ContractService";
import {
    ContractDataValidator
} from "@modules/user-service/services/contract/validator/ContractDataValidator";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {
    IContract,
    IContractResponse,
    IContractStatus,
    ICreateContract,
    IEsignatureStatus
} from "@modules/user-service/services/io/IContract";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { HttpMethods } from "@utils/http/HttpMethods";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { AxiosRequestConfig, AxiosResponse } from "axios";
import dotenv from "dotenv";
import { ValidationResult } from "joi";
import process from "node:process";

import pino from "pino";
import { FindOptions } from "sequelize";
import { WhereOptions } from "sequelize/types/model";

dotenv.config();

const logger: pino.Logger = createLogger(module);

/**
 * Service class for managing customers.
 */
export class ContractServiceImpl implements ContractService
{
    /**
     * Singleton instance of ContractService.
     */
    private static instance: ContractService;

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
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ContractService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of ContractService.
     *
     * @returns The singleton instance of ContractService.
     */
    public static getInstance(): ContractService
    {
        if (!ContractServiceImpl.instance)
        {
            ContractServiceImpl.instance = new ContractServiceImpl(Enforce);
        }

        return ContractServiceImpl.instance;
    }

    /**
     * Creates a new contract.
     *
     * @param body - The request body containing contract data.
     * @returns The created contract.
     * @throws ValidationError if validation fails.
     * @throws ServerError if contract creation fails.
     */
    // TODO: Optimize this method
    public async create(body: Partial<ICreateContract>): Promise<IContract>
    {
        const {
            company_name = "Reviro LLC",
            customer_company,
            customer_address,
            customer_country,
            customer_name,
            customer_vat,
            customer_zip,
            redirect_url,
            start_date,
            one_off_price,
            customer_city,
            email,
            logo_url = "https://front.meetchain.io/illustrations/logo.svg",
            amount,
            period,
            duration,
            licence_billing_cycle,
            licence_fee,
            social_contribution_fee,
            location_count,
            mobile = null,
            locale = null
        } = body;

        let contract: Contract;

        try
        {
            contract = await Contract.findOne({ where: { email } });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find contract with email ${email}, error: ${error.message}`);
        }

        if (contract)
        {
            return <IContract> this.validateOutput(contract.toJSON<IContract>(), ValidationTypes.SINGLE);
        }

        let customer: ICustomer;

        try
        {
            customer = await CustomerServiceImpl.getInstance().fetchByEmail({ email }, true, { attributes: ["customer_id"] });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find customer with email ${email}, error: ${error.message}`);
        }

        let response: AxiosResponse<IAxiosResponse>;

        const options: AxiosRequestConfig = {
            method: HttpMethods.GET,
            timeout: 60000,
            validateStatus: (): boolean => true,
            headers: {
                [Constants.CONTENT_TYPE]: "application/json",
                [Constants.ACCEPT_ENCODING]: "gzip,deflate,compress",
                [Constants.X_API_KEY]: process.env.OUTSCRAPER_API_KEY
            },
            params: {
                token: process.env.ESIGNATURE_SECRET
            }
        };
        const payload = {
            template_id: process.env.ESIGNATURE_TEMPLATE_ID,
            locale,
            custom_webhook_url: process.env.CONTRACT_SERVICE_WEBHOOK_URL,
            test: process.env.TEST_MODE === "true",
            custom_branding: {
                company_name,
                logo_url
            },
            signers: [
                {
                    name: customer_name,
                    auto_sign: true,
                    company_name,
                    signed_document_delivery_method: "email",
                    redirect_url,
                    email,
                    mobile
                }
            ],
            placeholder_fields: [
                {
                    api_key: "customer_company",
                    value: customer_company
                },
                {
                    api_key: "customer_address",
                    value: customer_address
                },
                {
                    api_key: "customer_country",
                    value: customer_country
                },
                {
                    api_key: "customer_name",
                    value: customer_name
                },
                {
                    api_key: "customer_vat",
                    value: customer_vat
                },
                {
                    api_key: "customer_zip",
                    value: customer_zip
                },
                {
                    api_key: "start_date",
                    value: start_date
                },
                {
                    api_key: "customer_city",
                    value: customer_city
                },
                {
                    api_key: "special_promotion",
                    value: period && amount ? `Sonderaktion: Die ersten ${period} Monate: ${amount} € pro Monat.` : ""
                },
                {
                    api_key: "duration",
                    value: duration
                },
                {
                    api_key: "licence_billing_cycle",
                    value: licence_billing_cycle
                },
                {
                    api_key: "licence_fee",
                    value: licence_fee
                },
                {
                    api_key: "social_contribution_fee",
                    value: social_contribution_fee
                },
                {
                    api_key: "location_count",
                    value: location_count
                },
                {
                    api_key: "one_off_price",
                    value: one_off_price
                }
            ],
            emails: {
                signature_request_subject: "Your document is ready to sign",
                signature_request_text: "Hi __FULL_NAME__, \n\n To review and sign the contract please press the button below \n\n Kind Regards",
                final_contract_subject: "Your document is signed",
                final_contract_text: "Hi __FULL_NAME__, \n\n Your document is signed.\n\nKind Regards"
            },
            metadata: JSON.stringify({
                customer_id: customer.customer_id
            })
        };

        try
        {
            response = await AxiosManager.getInstance().axiosClient.post(
                `${process.env.CONTRACT_SERVICE_URL}/contracts`, payload, options
            );
        }
        catch (error)
        {
            logger.error(`Failed to create contract: ${error.message}`);
            throw error;
        }

        logger.info({
            options,
            response
        }, "Esignature: Create contract response");

        if (!(response.data instanceof Object))
        {
            logger.error({
                req: options,
                res: response.data
            }, "Esignature: Create contract response is not json");

            throw new ServerError(ServerError.INTERNAL, "Esignature: response data is not json.");
        }

        const responseStatus: string = response?.data?.["status"]?.toLocaleLowerCase();

        if (response.status !== 200 && responseStatus !== IEsignatureStatus.QUEUED)
        {
            logger.error({
                req: options,
                res: response.data
            }, "Esignature: Create contract request failed");

            throw new ServerError(ServerError.INTERNAL, `Esignature: Create contract request failed: ${response.status}:${response.statusText}: ${JSON.stringify(response.data?.data || response.data)}`);
        }

        const validation: ValidationResult = ContractDataValidator.validateCreateResponseBody(response.data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const contractResponse: Partial<IContractResponse> = validation.value;

        try
        {
            const contract: Contract = await Contract.create({
                id: contractResponse.data.contract.id,
                template_id: process.env.ESIGNATURE_TEMPLATE_ID,
                email,
                locale,
                status: IContractStatus.PENDING,
                customer_id: customer.customer_id,
                name: contractResponse.data.contract.title,
                mobile: contractResponse.data.contract.signers[0].mobile,
                company_name: contractResponse.data.contract.signers[0].company_name,
                signing_order: contractResponse.data.contract.signers[0].id,
                auto_sign: contractResponse.data.contract.test,
                sign_page_url: contractResponse.data.contract.signers[0].sign_page_url
            });

            return <IContract> this.validateOutput(contract.toJSON<IContract>(), ValidationTypes.SINGLE);
        }
        catch (error)
        {
            logger.error(`Failed to create contract: ${error.message}`);
            throw new ServerError(ServerError.INTERNAL, `Failed to create contract: ${error.message}`);
        }
    };

    /**
     * Gets a contract by ID.
     *
     * @param body - The request body containing contract ID.
     * @param options
     * @returns The contract with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if contract retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}): Promise<IContract>
    {
        const { id } = body;

        let contract: Contract;

        try
        {
            contract = await Contract.findByPk(id, options);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get contract by id: ${error.message}`);
        }

        if (!contract)
        {
            throw new ServerError(ServerError.NOT_FOUND, `Contract with id: ${id} does not exist`);
        }

        return <IContract> this.validateOutput(contract.toJSON<IContract>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
    }

    /**
     * Gets a contract by external ID.
     *
     * @param body - The request body containing contract ID.
     * @param options  - The query options.
     * @param shouldThrow - A flag to determine if an error should be thrown if the contract is not found.
     * @returns The contract with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if contract retrieval fails.
     */
    public async fetchByExternalId(body: Partial<IById>, options: FindOptions = {}, shouldThrow: boolean = true): Promise<Contract>
    {
        const { id } = body;

        let contract: Contract;

        const where: WhereOptions = {
            id,
            ...options.where
        };

        if (options.where)
        {
            delete options.where;
        }

        try
        {
            contract = await Contract.findOne({ where, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get contract by external id: ${error.message}`);
        }

        if (!contract)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Contract with external id: ${id} does not exist`);
            }

            return null;
        }

        return contract;
    }

    /**
     * Gets a contract by Email.
     *
     * @param body - The request body containing email.
     * @param options - The query options.
     * @param shouldThrow - A flag to determine if an error should be thrown if the contract is not found.
     * @returns The contract with the specified email.
     * @throws ValidationError if validation fails.
     * @throws ServerError if contract retrieval fails.
     */
    public async fetchByEmail(body: Partial<IById>, shouldThrow: boolean = true, options: FindOptions = {}): Promise<IContract>
    {
        const { email } = body;
        let contract: Contract;

        try
        {
            contract = await Contract.findOne({ where: { email }, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to find contract with email ${email}, error: ${error.message}`);
        }

        if (!contract)
        {
            if (shouldThrow)
            {
                throw new ServerError(ServerError.NOT_FOUND, `Contract with email ${email} not found.`);
            }

            return null;
        }

        return <IContract> this.validateOutput(contract.toJSON<IContract>(), (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
    }

    /**
     * Gets all customers.
     *
     * @param params - The pagination parameters.
     * @param options - The query options.
     * @returns An array of all customers.
     * @throws ServerError if contract retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}): Promise<IPaginatedResult<IContract>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "customer_id",
            searchFields: [
                "email",
                "mobile"
            ]
        });

        let contracts: IPaginatedResult<IContract>;

        try
        {
            contracts = await PaginationUtils.paginate<Contract, IContract>(Contract, paginationParams, { where: filters, ...options });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customers with error:  ${error.message}`);
        }

        return <IPaginatedResult<IContract>> this.validateOutput(contracts, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    }

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param contract - The contract to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(contract: {} | {} [], type: ValidationTypes = ValidationTypes.SINGLE): IContract | IContract[] | IPaginatedResult<IContract>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: ContractDataValidator.outputValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: ContractDataValidator.outputAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](contract);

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
