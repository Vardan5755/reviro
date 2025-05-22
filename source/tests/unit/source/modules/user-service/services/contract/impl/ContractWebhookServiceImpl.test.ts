import {ContractWebhookServiceImpl} from "@modules/user-service/services/contract/impl/ContractWebhookServiceImpl";
import {ContractServiceImpl} from "@modules/user-service/services/contract/impl/ContractServiceImpl";
import {HttpError} from "@errors/HttpError";
import {InstantiationError} from "@errors/InstantiationError";
import {ValidationError} from "@errors/ValidationError";
import {IContractWebhookStatus} from "@modules/user-service/services/io/IContract";
import {SocketManager} from "@config/messaging/socket/SocketManager";
import {CustomerServiceImpl} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import {StringFormatter} from "@utils/formatter/string/StringFormatter";
import {
    ContractWebhookDataValidator
} from "@modules/user-service/services/contract/validator/ContractWebhookDataValidator";
import {ServerError} from "@errors/ServerError";
import {ContractWebhookService} from "@modules/user-service/services/contract/ContractWebhookService";
import {ContractService} from "@modules/user-service/services/contract/ContractService";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

const logger: pino.Logger = createLogger(module);

jest.mock("@modules/user-service/services/contract/impl/ContractServiceImpl", () => ({
    ContractServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            fetchByExternalId: jest.fn()
        })
    }
}));
jest.mock("@modules/user-service/services/contract/validator/ContractWebhookDataValidator", () => ({
    ContractWebhookDataValidator: {
        validateContractWebhookBaseResponse: jest.fn(),
        validateContractSignedWebhookResponse: jest.fn(),
        validateContractErroredWebhookResponse: jest.fn()
    }
}));
jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl", () => ({
    CustomerServiceImpl: {
        getInstance: jest.fn().mockReturnValue({
            update: jest.fn()
        })
    }
}));
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

const mockContractService: ContractService = ContractServiceImpl.getInstance();
const mockCustomerService = CustomerServiceImpl.getInstance();
const mockSocketManager: SocketManager = SocketManager.getInstance();

describe("ContractWebhookServiceImpl", () => {
    let service: ContractWebhookService;

    const validData = {
        secret_token: "valid_token",
        status: IContractWebhookStatus.CONTRACT_SIGNED,
        data: {
            contract: {
                id: "contract-id",
                metadata: "{}"
            }
        }
    };

    const mockValidation = {
        error: null,
        value: validData
    };

    beforeEach(() => {
        service = ContractWebhookServiceImpl.getInstance();
        jest.clearAllMocks();
    });

    it("should throw InstantiationError if instantiated directly", (): void => {
        expect(() => new ContractWebhookServiceImpl(Enforce)).toThrow(InstantiationError);
    });

    it("should process valid contract webhook data", async (): Promise<void> => {
        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        const handleContractSignedWebhook = jest.spyOn(service, "handleContractSignedWebhook" as any)
            .mockResolvedValueOnce(undefined);

        const handleContractErroredWebhook = jest.spyOn(service, "handleContractErroredWebhook" as any)
            .mockResolvedValueOnce(undefined);

        await service.handleWebhook(validData);

        expect(handleContractSignedWebhook).toHaveBeenCalledWith(validData);
        expect(handleContractErroredWebhook).not.toHaveBeenCalled();
    });

    it("should throw ValidationError if validation fails in handleWebhook", async (): Promise<void> => {
        const mockValidation = {
            error: {
                message: "Invalid secret token"
            },
            value: validData
        };

        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        await expect(service.handleWebhook(validData)).rejects.toThrow(ValidationError);
    });

    it("should throw HttpError if secret token is invalid", async (): Promise<void> => {
        const validData = {secret_token: "invalid_token", status: IContractWebhookStatus.CONTRACT_SIGNED};
        const mockValidation = {error: null, value: validData};

        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        await expect(service.handleWebhook(validData)).rejects.toThrow(HttpError);
    });

    it("should handle CONTRACT_SIGNED webhook status", async (): Promise<void> => {
        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        jest.spyOn(ContractWebhookDataValidator, "validateContractSignedWebhookResponse").mockReturnValue({
            error: null,
            value: {data: {contract: {id: "123", metadata: "{}"}}}
        });
        process.env.ESIGNATURE_SECRET = "valid_token";

        const mockContract = {update: jest.fn()};

        (mockContractService.fetchByExternalId as jest.Mock).mockResolvedValue(mockContract);
        jest.spyOn(StringFormatter, "toJson").mockReturnValue({customer_id: "customer_id"});
        jest.spyOn(mockCustomerService, "update").mockResolvedValue(undefined);
        jest.spyOn(SocketManager.getInstance(), "broadcast").mockImplementation((): void => {
        });
        await service.handleWebhook(validData);

        expect(mockContract.update).toHaveBeenCalled();
        expect(mockCustomerService.update).toHaveBeenCalled();
        expect(mockSocketManager.broadcast).toHaveBeenCalled();
    });

    it("should log a warning for unknown contract webhook status", async (): Promise<void> => {
        const unknownData = {secret_token: "valid_token", status: "UNKNOWN_STATUS"};
        const mockValidation = {error: null, value: unknownData};

        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        await service.handleWebhook(unknownData);

        expect(logger.warn).toHaveBeenCalledWith("Unknown contract webhook status: UNKNOWN_STATUS");
    });

    it("should throw ServerError if an error occurs while processing contract signed webhook", async (): Promise<void> => {
        (ContractWebhookDataValidator.validateContractSignedWebhookResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        const contractServiceSpy = jest.spyOn(mockContractService, "fetchByExternalId").mockRejectedValue(new Error("Database error"));

        await expect(service["handleContractSignedWebhook"](validData))
            .rejects.toThrow(ServerError);

        expect(logger.error).toHaveBeenCalledWith("Failed to process webhook data: Database error");
        expect(contractServiceSpy).toHaveBeenCalled();
    });

    it("should handle CONTRACT_ERRORED webhook status", async (): Promise<void> => {
        const validData = {secret_token: "valid_token", status: IContractWebhookStatus.ERROR};
        const mockValidation = {error: null, value: validData};

        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        jest.spyOn(ContractWebhookDataValidator, "validateContractErroredWebhookResponse").mockReturnValue({
            error: null,
            value: validData
        });
        process.env.ESIGNATURE_SECRET = "valid_token";

        await service.handleWebhook(validData);

        expect(mockSocketManager.broadcast).not.toHaveBeenCalled();
    });

    it("should throw ValidationError if contract signed webhook validation fails", async (): Promise<void> => {
        const mockValidation = {
            error: {
                message: "Invalid contract data"
            },
            value: validData
        };

        (ContractWebhookDataValidator.validateContractSignedWebhookResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        await expect(service["handleContractSignedWebhook"](validData))
            .rejects.toThrow(ValidationError);
        await expect(service["handleContractSignedWebhook"](validData))
            .rejects.toThrow("Invalid contract data");
    });

    it("should throw ServerError if contract not found in handleContractSignedWebhook", async (): Promise<void> => {
        (ContractWebhookDataValidator.validateContractWebhookBaseResponse as jest.Mock).mockReturnValue(mockValidation);
        jest.spyOn(ContractWebhookDataValidator, "validateContractSignedWebhookResponse").mockReturnValue({
            error: null,
            value: {data: {contract: {id: "123", metadata: "{}"}}}
        });
        (mockContractService.fetchByExternalId as jest.Mock).mockResolvedValue(null);
        process.env.ESIGNATURE_SECRET = "valid_token";

        await expect(service.handleWebhook(validData)).rejects.toThrow(ServerError);
    });

    it("should throw ServerError if error occurs while updating contract or customer", async () => {
        (ContractWebhookDataValidator.validateContractSignedWebhookResponse as jest.Mock).mockReturnValue(mockValidation);
        process.env.ESIGNATURE_SECRET = "valid_token";

        const mockContract = {
            update: jest.fn().mockRejectedValue(new Error("Contract update error"))
        };
        jest.spyOn(mockContractService, "fetchByExternalId").mockResolvedValue(mockContract as any);

        jest.spyOn(CustomerServiceImpl.getInstance(), "update").mockRejectedValue(new Error("Customer update error"));

        await expect(service["handleContractSignedWebhook"](validData))
            .rejects.toThrow(ServerError);

        expect(logger.error).toHaveBeenCalledWith("Failed to process webhook data: Contract update error");
    });

    describe("handleContractErroredWebhook", () => {
        it("should not throw an error when valid data is provided", async (): Promise<void> => {
            (ContractWebhookDataValidator.validateContractErroredWebhookResponse as jest.Mock).mockReturnValue(mockValidation);

            process.env.ESIGNATURE_SECRET = "valid_token";

            await expect(service["handleContractErroredWebhook"](validData)).resolves.not.toThrow();
        });

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            const invalidData = {
                secret_token: "valid_token",
                status: IContractWebhookStatus.ERROR,
                data: {}
            };

            const mockValidation = {
                error: {message: "Invalid contract data"},
                value: invalidData
            };

            (ContractWebhookDataValidator.validateContractErroredWebhookResponse as jest.Mock).mockReturnValue(mockValidation);

            process.env.ESIGNATURE_SECRET = "valid_token";

            await expect(service["handleContractErroredWebhook"](invalidData))
                .rejects
                .toThrow(new ValidationError(ValidationError.INPUT, "Invalid contract data"));
        });
    });
});

function Enforce(): void {
}
