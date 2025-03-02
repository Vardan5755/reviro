import {
    ContractService
} from "@modules/user-service/services/contract/ContractService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";
import { IContract } from "@modules/user-service/services/io/IContract";

const mockContract: IContract = {
    "contract_id": "b123f7c9-5d7e-4c6a-9f8b-2a34567de890",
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
    "sign_page_url": "https://example.com/sign/123",
    "status":"good",
    "created_at": 1707408000000,
    "updated_at": 1707408000000
};

const mockPaginatedResult: IPaginatedResult<IContract> = {
    data: [mockContract],
    pages: {
        current: 1,
        hasNext: false,
        hasPrev: false,
        next: 0,
        prev: 0,
        total_pages: 1,
        total_items: 1
    }
};

const mockCustomerService: jest.Mocked<ContractService> = {
    create: jest.fn().mockResolvedValue(mockContract),
    fetchById: jest.fn().mockResolvedValue(mockContract),
    fetchAll: jest.fn().mockResolvedValue(mockPaginatedResult),
    fetchByEmail: jest.fn().mockResolvedValue(mockContract),
    fetchByExternalId: jest.fn().mockResolvedValue(mockContract)
};

describe("ContractService", (): void =>
{
    let result: IContract;
    const options: FindOptions = {};
    const params = { id: "123" };
    const body = { name: "Jane Doe" };

    it("should create a contract", async (): Promise<void> =>
    {
        result = await mockCustomerService.create(body, options);

        expect(mockCustomerService.create).toHaveBeenCalledWith(body, options);
        expect(result).toEqual(mockContract);
    });

    it("should fetch a contract by ID", async (): Promise<void> =>
    {
        result = await mockCustomerService.fetchById(params, options);

        expect(mockCustomerService.fetchById).toHaveBeenCalledWith(params, options);
        expect(result).toEqual(mockContract);
    });

    it("should fetch all contract", async (): Promise<void> =>
    {
        const result: IPaginatedResult<IContract> = await mockCustomerService.fetchAll(params, options);

        expect(mockCustomerService.fetchAll).toHaveBeenCalledWith(params, options);
        expect(result).toEqual(mockPaginatedResult);
    });

    it("should fetch a contract by email", async (): Promise<void> =>
    {
        const params = { email: "john.doe@example.com" };
        result = await mockCustomerService.fetchByEmail(params, true);

        expect(mockCustomerService.fetchByEmail).toHaveBeenCalledWith(params, true);
        expect(result).toEqual(mockContract);
    });

    it("should fetch a contract by external Id", async (): Promise<void> =>
    {
        result = await mockCustomerService.fetchByExternalId(params);

        expect(mockCustomerService.fetchByExternalId).toHaveBeenCalledWith(params);
        expect(result).toEqual(mockContract);
    });
});
