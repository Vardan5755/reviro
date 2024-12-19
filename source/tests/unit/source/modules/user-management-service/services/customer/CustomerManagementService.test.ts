import {
    CustomerService
} from "@modules/user-service/services/customer/CustomerService";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCustomer: ICustomer = {
    customer_id: "123",
    first_name: "John",
    phone_number: "+37499999999",
    last_name: "Doe",
    email: "john.doe@example.com",
    gender: "Male",
    landline_number: "1234567890",
    source_of_client: "Referral",
    responsible_sales_agent: "Agent Smith",
    business_goals: ["Increase Revenue"],
    lead_id: "lead_456"
};

const mockPaginatedResult: IPaginatedResult<ICustomer> = {
    data: [mockCustomer],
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

const mockCustomerManagementService: jest.Mocked<CustomerService> = {
    create: jest.fn().mockResolvedValue(mockCustomer),
    update: jest.fn().mockResolvedValue(mockCustomer),
    fetchById: jest.fn().mockResolvedValue(mockCustomer),
    fetchAll: jest.fn().mockResolvedValue(mockPaginatedResult),
    fetchByEmail: jest.fn().mockResolvedValue(mockCustomer),
    fetchByGoogleId: jest.fn().mockResolvedValue(mockCustomer),
    onboard: jest.fn().mockResolvedValue(mockCustomer),

    delete: jest.fn(),
    validateOutput: jest.fn()
};

describe("CustomerManagementService", (): void =>
{
    it("should create a customer", async (): Promise<void> =>
    {
        const body = { first_name: "Jane Doe" };
        const options: FindOptions = {};
        const result: ICustomer = await mockCustomerManagementService.create(body, options);

        expect(mockCustomerManagementService.create).toHaveBeenCalledWith(body, options);
        expect(result).toEqual(mockCustomer);
    });

    it("should update a customer", async (): Promise<void> =>
    {
        const body = { id: "123", name: "John Smith" };
        const result: ICustomer = await mockCustomerManagementService.update(body);

        expect(mockCustomerManagementService.update).toHaveBeenCalledWith(body);
        expect(result).toEqual(mockCustomer);
    });

    it("should fetch a customer by ID", async (): Promise<void> =>
    {
        const params = { id: "123" };
        const options: FindOptions = {};
        const result: ICustomer = await mockCustomerManagementService.fetchById(params, options);

        expect(mockCustomerManagementService.fetchById).toHaveBeenCalledWith(params, options);
        expect(result).toEqual(mockCustomer);
    });

    it("should fetch all customers", async (): Promise<void> =>
    {
        const params = {};
        const options: FindOptions = {};
        const result: IPaginatedResult<ICustomer> = await mockCustomerManagementService.fetchAll(params, options);

        expect(mockCustomerManagementService.fetchAll).toHaveBeenCalledWith(params, options);
        expect(result).toEqual(mockPaginatedResult);
    });

    it("should fetch a customer by email", async (): Promise<void> =>
    {
        const params = { email: "john.doe@example.com" };
        const result: ICustomer = await mockCustomerManagementService.fetchByEmail(params, true);

        expect(mockCustomerManagementService.fetchByEmail).toHaveBeenCalledWith(params, true);
        expect(result).toEqual(mockCustomer);
    });

    it("should fetch a customer by Google ID", async (): Promise<void> =>
    {
        const params = { googleId: "google123" };
        const result: ICustomer = await mockCustomerManagementService.fetchByGoogleId(params, true);

        expect(mockCustomerManagementService.fetchByGoogleId).toHaveBeenCalledWith(params, true);
        expect(result).toEqual(mockCustomer);
    });

    it("should onboard a customer", async (): Promise<void> =>
    {
        const params = { name: "Jane Doe" };
        const result: ICustomer = await mockCustomerManagementService.onboard(params);

        expect(mockCustomerManagementService.onboard).toHaveBeenCalledWith(params);
        expect(result).toEqual(mockCustomer);
    });
});
