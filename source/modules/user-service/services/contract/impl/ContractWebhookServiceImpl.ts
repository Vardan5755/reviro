import Contract from "@config/db/models/Contract";
import { SocketEvents } from "@config/messaging/socket/io/ISocket";
import { SocketManager } from "@config/messaging/socket/SocketManager";
import { HttpError } from "@errors/HttpError";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import {
    ContractService
} from "@modules/user-service/services/contract/ContractService";
import {
    ContractWebhookService
} from "@modules/user-service/services/contract/ContractWebhookService";
import {
    ContractServiceImpl
} from "@modules/user-service/services/contract/impl/ContractServiceImpl";
import {
    ContractWebhookDataValidator
} from "@modules/user-service/services/contract/validator/ContractWebhookDataValidator";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {
    IContractSignedWebhookResponse,
    IContractStatus,
    IContractWebhookStatus
} from "@modules/user-service/services/io/IContract";
import {
    ICustomer,
    OnboardingStatuses
} from "@modules/user-service/services/io/ICustomer";
import { StringFormatter } from "@utils/formatter/string/StringFormatter";
import { createLogger } from "@utils/logger/Log";
import { ValidationResult } from "joi";
import process from "node:process";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

export class ContractWebhookServiceImpl implements ContractWebhookService
{
    /**
     * Singleton instance of ContractWebhookService.
     * @private
     */
    private static instance: ContractWebhookService;

    /**
     * The ContractService instance to use for contract operations.
     * @private
     */
    private contractService: ContractService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use ContractWebhookService.getInstance() instead of new.");
        }

        this.contractService = ContractServiceImpl.getInstance();
    }

    /**
     * Gets the singleton instance of ContractWebhookService.
     *
     * @returns The singleton instance of ContractWebhookService.
     */
    public static getInstance(): ContractWebhookService
    {
        if (!ContractWebhookServiceImpl.instance)
        {
            ContractWebhookServiceImpl.instance = new ContractWebhookServiceImpl(Enforce);
        }

        return ContractWebhookServiceImpl.instance;
    }

    /**
     * Webhook.
     *
     * @param data - The request body containing webhook data.
     * @returns The void.
     * @throws ValidationError if validation fails.
     * @throws ServerError if webhook fails.
     */
    public async handleWebhook(data: {}): Promise<void>
    {
        logger.info(data, "Processing contract webhook data.");

        const baseValidation: ValidationResult = ContractWebhookDataValidator.validateContractWebhookBaseResponse(data);

        if (baseValidation.error)
        {
            throw new ValidationError(ValidationError.INPUT, baseValidation.error.message);
        }

        if (process.env.ESIGNATURE_SECRET !== baseValidation.value.secret_token)
        {
            throw new HttpError(HttpError.NOT_AUTHORIZED, "Invalid secret token");
        }

        switch (baseValidation.value.status)
        {
            case IContractWebhookStatus.CONTRACT_SIGNED:
                await this.handleContractSignedWebhook(data);
                break;
            case IContractWebhookStatus.ERROR:
                await this.handleContractErroredWebhook(data);
                break;
            default:
                logger.warn(`Unknown contract webhook status: ${baseValidation.value.status}`);
        }
    }

    /**
     * Handles the contract signed webhook.
     *
     * @param data
     * @private
     */
    private async handleContractSignedWebhook(data: {}): Promise<void>
    {
        const validation: ValidationResult = ContractWebhookDataValidator.validateContractSignedWebhookResponse(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        let contract: Contract;

        const contractData: IContractSignedWebhookResponse = validation.value;

        try
        {
            contract = await this.contractService.fetchByExternalId(
                { id: contractData.data.contract.id },
                { where: { status: IContractStatus.PENDING } },
                false
            );
        }
        catch (error)
        {
            logger.error(`Failed to process webhook data: ${error.message}`);
            throw new ServerError(ServerError.INTERNAL, error.message);
        }

        if (!contract)
        {
            const message: string = `Pending Contract with external id ${contractData.data.contract.id} not found:`;
            logger.error(message);
            throw new ServerError(ServerError.NOT_FOUND, message);
        }

        try
        {
            const metadata: Partial<ICustomer> = StringFormatter.toJson(contractData.data.contract.metadata) as Partial<ICustomer>;
            await contract.update({ status: IContractStatus.SIGNED });

            await CustomerServiceImpl.getInstance().update(
                {
                    id: metadata.customer_id,
                    onboarding_status: OnboardingStatuses.CONTRACT_SIGNED
                }
            );

            SocketManager.getInstance().broadcast(SocketEvents.SELF_ONBOARDING, {
                onboarding_status: OnboardingStatuses.CONTRACT_SIGNED
            });
        }
        catch (error)
        {
            logger.error(`Failed to process webhook data: ${error.message}`);
            throw new ServerError(ServerError.INTERNAL, error.message);
        }
    }

    /**
     * Handles the contract errored webhook.
     *
     * @param data - The data to process.
     * @private
     */
    private async handleContractErroredWebhook(data: {}): Promise<void>
    {
        // TODO: This is a temporary implementation.
        //  We need to understand what is the best way to handle errored webhooks.
        const validation: ValidationResult = ContractWebhookDataValidator.validateContractErroredWebhookResponse(data);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.INPUT, validation.error.message);
        }

        const errorMessage: string = JSON.stringify(validation.value.data);

        logger.error(`Contract errored: ${errorMessage}`);
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
