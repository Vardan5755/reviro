import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ContractServiceImpl } from "@modules/user-service/services/contract/impl/ContractServiceImpl";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ContractDataValidator } from "@modules/user-service/services/contract/validator/ContractDataValidator";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { ContractService } from "@modules/user-service/services/contract/ContractService";
import { IContract } from "@modules/user-service/services/io/IContract";
import Contract from "@config/db/models/Contract";
import { AxiosManager } from "@config/axios/AxiosManager";
import { ValidationError } from "@errors/ValidationError";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/axios/AxiosManager", () =>
{
    const mockResponse = {
        status: 200,
        statusText: "ACCEPTED",
        validateStatus:jest.fn((): boolean => true),
        data: {
            "status": "active",
            "data": {
                "contract": {
                    "id": "12345",
                    "status": "pending",
                    "title": "Service Agreement",
                    "signers": [
                        {
                            "id": "s1",
                            "name": "John Doe",
                            "email": "john.doe@example.com",
                            "sign_page_url": "https://example.com/sign"
                        }
                    ]
                }
            }
        }
    };

    return {
        AxiosManager: {
            getInstance: jest.fn().mockReturnValue({
                axiosClient: {
                    get: jest.fn().mockResolvedValue(mockResponse),
                    post: jest.fn().mockResolvedValue(mockResponse)
                }
            })
        }
    };
});

jest.mock("@config/db/models/Contract", () =>
{
    const contract = {
        "contract_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de890",
        "id": "c456d8e1-3a4b-5c6d-7e8f-9a01234b5678",
        "customer_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de877",
        "template_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de866",
        "name": "John Doe",
        "locale": "en-US",
        "email": "johndoe@example.com",
        "mobile": "+1234567890",
        "company_name": "Tech Corp",
        "signing_order": "1",
        "auto_sign": "true",
        "redirect_url": "https://example.com/redirect",
        "sign_page_url": "https://example.com/sign/123",
        "created_at": 1707408000000,
        "updated_at": 1707408000000
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...contract,
            dataValues: {
                ...contract
            },
            toJSON: jest.fn().mockReturnValue({
                ...contract
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...contract
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...contract
            })
        }),
        destroy: jest.fn().mockReturnValue({
            ngo_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...contract
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/Customer", () =>
{
    const customer = {
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        first_name: "John",
        phone_number: "+37499999999",
        last_name: "Doe",
        email: "john.doe@example.com",
        gender: "Male",
        landline_number: "1234567890",
        source_of_client: "Referral",
        responsible_sales_agent: "Agent Smith",
        business_goals: ["Increase Revenue"],
        lead_id: "lead_456",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne:  jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...customer
            })
        })
    };
});

jest.mock("axios");

const createdContract = {
    "contract_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de890",
    "id": "c456d8e1-3a4b-5c6d-7e8f-9a01234b5678",
    "customer_id": "cust-78901",
    "template_id": "tmpl-56789",
    "name": "John Doe",
    "locale": "en-US",
    "status":"good",
    "email": "johndoe@example.com",
    "mobile": "+1234567890",
    "company_name": "Tech Corp",
    "signing_order": "1",
    "auto_sign": "true",
    "redirect_url": "https://example.com/redirect",
    "sign_page_url": "https://example.com/sign/123",
    "created_at": 1707408000000,
    "updated_at": 1707408000000
};

describe("ContractServiceImpl", (): void =>
{
    let contractService: ContractServiceImpl;
    let result: IContract;
    const body = { id: "1" };
    const errorMessage = "Database error";
    const mockContract = {
        toJSON: jest.fn().mockReturnValue({
            id: 1,
            slug: "Test Company"
        })
    };
    beforeEach((): void =>
    {
        jest.clearAllMocks();
        contractService = ContractServiceImpl.getInstance() as ContractServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ContractService = ContractServiceImpl.getInstance();
            const instance2: ContractService = ContractServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): ContractServiceImpl => new ContractServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("validateOutput()", (): void =>
    {
        const mockContract = { id: 1, name: "Test Contract" };

        it("should return the validation value when output is valid", (): void =>
        {
            const mockValidationResult = {
                error: null,
                value: mockContract
            };

            const spy = jest.spyOn(ContractDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

            const result = contractService.validateOutput(mockContract, ValidationTypes.SINGLE);

            expect(result).toEqual(mockContract);

            expect(spy).toHaveBeenCalledWith(mockContract);

            spy.mockRestore();
        });

        it("should throw a ValidationError if validation fails for SINGLE type", (): void =>
        {
            const validationError = {
                error: new ValidationError("OUTPUT", "Invalid contract data"),
                value: null
            };

            const spy = jest.spyOn(ContractDataValidator, "outputValidate").mockReturnValue(validationError as any);

            const validateOutput = (): void =>
            {
                contractService.validateOutput(mockContract, ValidationTypes.SINGLE);
            };

            expect(validateOutput).toThrow(
                new ValidationError("OUTPUT", "Invalid contract data")
            );
            spy.mockRestore();
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should fetch a ngo by ID successfully", async (): Promise<void> =>
        {
            const mockContract = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(contractService, "validateOutput").mockReturnValue(createdContract);
            Contract.findByPk = jest.fn().mockResolvedValue(mockContract);

            await contractService.fetchById(body);

            expect(Contract.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> =>
        {
            Contract.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(contractService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get contract by id: ${errorMessage}`)
            );
        });

        it("should throw a ServerError if ngo with the given ID does not exist", async (): Promise<void> =>
        {
            Contract.findByPk = jest.fn().mockResolvedValue(null);

            await expect(contractService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Contract with id: 1 does not exist")
            );
        });
    });

    describe("fetchByExternalId()", (): void =>
    {
        it("should fetch a ngo by ID successfully", async (): Promise<void> =>
        {
            jest.spyOn(contractService, "validateOutput").mockReturnValue(createdContract);
            Contract.findOne = jest.fn().mockResolvedValue(mockContract);

            await contractService.fetchByExternalId(body);

            expect(Contract.findOne).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> =>
        {
            Contract.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(contractService.fetchByExternalId(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get contract by external id: ${errorMessage}`)
            );
        });

        it("should throw a ServerError if ngo with the given ID does not exist", async (): Promise<void> =>
        {
            Contract.findOne = jest.fn().mockResolvedValue(null);

            await expect(contractService.fetchByExternalId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Contract with external id: 1 does not exist")
            );
        });

        it("should delete options.where when it exists", async (): Promise<void> =>
        {
            const options = { where: { someField: "someValue" } };

            Contract.findOne = jest.fn().mockResolvedValue(mockContract);
            await contractService.fetchByExternalId(body, options);

            expect(options.where).toBeUndefined();
        });

        it("should return null if contract does not exist and shouldThrow is false", async (): Promise<void> =>
        {
            Contract.findOne = jest.fn().mockResolvedValue(null);

            result = await contractService.fetchByExternalId(body, {}, false);

            expect(result).toBeNull();
        });
    });

    describe("fetchByEmail()", (): void =>
    {
        const body = { email: "test@example.com" };

        it("should fetch a ngo by email successfully", async (): Promise<void> =>
        {
            jest.spyOn(contractService, "validateOutput").mockReturnValue(createdContract);
            Contract.findOne = jest.fn().mockResolvedValue(mockContract);

            await contractService.fetchByEmail(body);

            expect(Contract.findOne).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> =>
        {
            Contract.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(contractService.fetchByEmail(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to find contract with email ${body.email}, error: ${errorMessage}`)
            );
        });

        it("should return null if ngo with the given email does not exist and shouldThrow is false", async (): Promise<void> =>
        {
            Contract.findOne = jest.fn().mockResolvedValue(null);

            result = await contractService.fetchByEmail(body, false);

            expect(result).toBeNull();
        });

        it("should throw a ServerError if ngo with the given ID does not exist", async (): Promise<void> =>
        {
            Contract.findOne = jest.fn().mockResolvedValue(null);

            await expect(contractService.fetchByEmail(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Contract with email ${body.email} not found.`)
            );
        });
    });

    describe("create()", (): void =>
    {
        const requestBody = {
            "id": "c456d8e1-3a4b-5c6d-7e8f-9a01234b5678",
            "customer_id": "cust-78901",
            "template_id": "tmpl-56789",
            "name": "John Doe",
            "locale": "en-US",
            "email": "johndoe@example.com",
            "mobile": "+1234567890",
            "company_name": "Tech Corp",
            "signing_order": "1",
            "auto_sign": "true",
            "redirect_url": "https://example.com/redirect",
            "sign_page_url": "https://example.com/sign/123"
        };

        it("should return an existing contract if found", async (): Promise<void> =>
        {
            await contractService.create(requestBody);

            expect(Contract.findOne).toHaveBeenCalledWith({ where: { email: requestBody.email } });
        });

        it("should throw a ServerError if Contract.findOne fails", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to find contract with email ${requestBody.email}, error: DB error`)
            );
        });

        it("should make an API request and create a new contract if not found", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(null);

            await contractService.create(requestBody);

            expect(AxiosManager.getInstance().axiosClient.post).toHaveBeenCalled();
            expect(Contract.create).toHaveBeenCalled();
        });

        it("should throw a ServerError if contract creation fails", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(null);
            (Contract.create as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to create contract: DB error")
            );
        });

        it("should throw a ServerError if response data is not a valid JSON object", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(null);
            (AxiosManager.getInstance().axiosClient.post as any).mockResolvedValue({
                data: "This is not a JSON object"
            });

            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Esignature: response data is not json.")
            );
        });

        it("should return a contract if found and validate the output", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(mockContract);

            jest.spyOn(contractService, "validateOutput").mockReturnValue(createdContract);

            result = await contractService.create(requestBody);

            expect(mockContract.toJSON).toHaveBeenCalled();
            expect(contractService.validateOutput).toHaveBeenCalledWith(mockContract.toJSON(), ValidationTypes.SINGLE);

            expect(result).toEqual(createdContract);
        });

        it("should throw a ServerError if the contract creation response status is not 200 or status is not QUEUED", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(null);
            (AxiosManager.getInstance().axiosClient.post as any).mockResolvedValue({
                status: 500,
                statusText: "Internal Server Error",
                data: {
                    status: "failed"
                }
            });

            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Esignature: Create contract request failed: 500:Internal Server Error: {\"status\":\"failed\"}")
            );
        });

        it("should throw a ValidationError if contract creation response is invalid", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(null);
            (AxiosManager.getInstance().axiosClient.post as any).mockResolvedValue({
                status: 200,
                statusText: "OK",
                data: {
                    status: "queued",
                    contract: {
                        id: "contract-id",
                        title: "Sample Contract",
                        signers: [{ id: "signer-id", mobile: "+123456789" }]
                    }
                }
            });

            const validationError = {
                message: "Invalid contract data"
            };
            ContractDataValidator.validateCreateResponseBody = jest.fn().mockReturnValue({
                error: validationError,
                value: null
            });

            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ValidationError(ValidationError.INPUT, validationError.message)
            );
        });

        it("should throw a ServerError if API request fails", async (): Promise<void> =>
        {
            (Contract.findOne as jest.Mock).mockResolvedValue(null);
            (AxiosManager.getInstance().axiosClient.post as any).mockRejectedValue(new Error("API error"));
            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "API error")
            );
        });

        it("should throw a ServerError if fetching the customer fails", async (): Promise<void> =>
        {
            jest.spyOn(CustomerServiceImpl.getInstance(), "fetchByEmail").mockRejectedValue(new Error("Customer not found"));

            await expect(contractService.create(requestBody)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to find customer with email ${requestBody.email}, error: Customer not found`)
            );
        });
    });

    describe("fetchAll()", (): void =>
    {
        const params = { page: 1, size: 10 };
        const mockPaginate = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };
        const options = { where: { first_name: "Nonexistent" } };
        it("should fetch all ngos successfully", async (): Promise<void> =>
        {
            const options = {};
            const mockUser = {
                rows: [
                    {
                        id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        name: "John Doe",
                        email: "john.doe@example.com"
                    }
                ],
                count: 1,
                page: 1,
                totalPages: 1
            };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            const validateOutputMock = jest.spyOn(contractService, "validateOutput").mockReturnValue(createdContract);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await contractService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching ngos fails", async (): Promise<void> =>
        {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(contractService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IContract>);

            const result: IPaginatedResult<IContract> = await contractService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Contract,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });

        it("should throw a ServerError if fetching ngos fails", async (): Promise<void> =>
        {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(contractService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all customers with error:  Database connection failed"));
        });
    });
});
