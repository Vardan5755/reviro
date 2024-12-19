import { IDeleteBody } from "@common/io/ICustomService";
import Customer from "@config/db/models/Customer";
import { PostgresManager } from "@config/db/PostgresManager";
import { RabbitManager } from "@config/rabbit/RabbitManager";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { CustomerDataValidator } from "@modules/user-service/services/customer/validator/CustomerDataValidator";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { FileUtils } from "@utils/file/FileUtils";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import Role from "@config/db/models/Role";
import { IRoleTypes } from "@config/init/auth/AuthData";

jest.mock("@config/db/models/Customer");
jest.mock("@modules/user-service/services/customer/validator/CustomerDataValidator");
jest.mock("@config/rabbit/RabbitManager");

jest.mock("../../../../../../../../utils/file/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@utils/pagination/app/PaginationUtils", () => ({
    PaginationUtils: {
        paginate: jest.fn(),
        prepareFetchOptions: jest.fn()
    }
}));

jest.mock("@config/db/models/Customer", () =>
{
    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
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
            })
        }),
        destroy: jest.fn().mockReturnValue({
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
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
                    })
                }
            ]
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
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
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        customer_id: "381efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        first_name: "John",
                        last_name: "Doe",
                        phone_number: "+37499999999",
                        email: "john.doe@example.com",
                        gender: "Male",
                        landline_number: "1234567890",
                        source_of_client: "Referral",
                        responsible_sales_agent: "Agent Smith",
                        business_goals: ["Increase Revenue"],
                        lead_id: "lead_456",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ],
            count: 1
        })
    };
});

jest.mock("@config/db/models/Role", () =>
{
    return {
        findOne: jest.fn()

    };
});

const customer = {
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

const createdCustomer = {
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
} as ICustomer;

describe("CustomerServiceImpl", (): void =>
{
    let service: CustomerServiceImpl;

    beforeEach((): void =>
    {
        service = CustomerServiceImpl.getInstance() as CustomerServiceImpl;
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("create", (): void =>
    {
        it("should throw ServerError if customer creation fails", async (): Promise<void> =>
        {
            const body = { email: "test@example.com" };
            (CustomerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.create as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.create(body)).rejects.toThrow(ServerError);
        });

        it("should return the created customer on success", async (): Promise<void> =>
        {
            const mockCustomerInstance = {
                toJSON: jest.fn().mockReturnValue(createdCustomer),
                $set: jest.fn().mockResolvedValue(undefined)
            };

            (CustomerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({ value: customer });
            (Customer.create as jest.Mock).mockResolvedValue(mockCustomerInstance);

            const mockRoleInstance = { id: 1, name: IRoleTypes.Customer };
            (Role.findOne as jest.Mock).mockResolvedValue(mockRoleInstance);

            jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            const result: ICustomer = await service.create(customer);

            expect(result).toEqual(createdCustomer);
            expect(Customer.create).toHaveBeenCalled();
            expect(mockCustomerInstance.$set).toHaveBeenCalledWith("roles", [mockRoleInstance], { transaction: undefined });
        });
    });

    describe("delete", (): void =>
    {
        it("should throw ServerError if no customer is deleted", async (): Promise<void> =>
        {
            const body = { id: "123" };
            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.destroy as jest.Mock).mockResolvedValue(0);

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if deletion fails", async (): Promise<void> =>
        {
            const body = { id: "123" };
            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.destroy as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it("should return delete count and ID on successful deletion", async (): Promise<void> =>
        {
            const body = { id: "123" };
            const mockUser = {
                id: "123",
                image: "image.jpg",
                destroy: jest.fn().mockResolvedValue(1)
            };

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const result: IDeleteBody = await service.delete(body);

            expect(result).toEqual({ id: "123" });
            expect(mockUser.destroy).toHaveBeenCalledWith({ force: true });
        });
    });

    describe("update", (): void =>
    {
        it("should throw ServerError if customer is not found", async (): Promise<void> =>
        {
            const body = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "John Doe"
            };

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            (Customer.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.update(body)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, `Customer with ID ${body.id} not found.`));
        });

        it("should throw ServerError if update fails after finding user", async (): Promise<void> =>
        {
            const body = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "John Doe"
            };

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            const mockUser = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                image: "old-image.jpg",
                update: jest.fn().mockRejectedValue(new Error("DB error")),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name
                })
            };
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "DB error")
            );
        });

        it("should successfully update the customer and return updated data", async (): Promise<void> =>
        {
            const body = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                name: "John Doe",
                image: "new-image.jpg"
            };
            const mockUser = {
                id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
                image: "old-image.jpg",
                update: jest.fn().mockResolvedValue([1]),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name,
                    image: "new-image.jpg"
                })
            };

            jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            (FileUtils.updateImage as jest.Mock).mockResolvedValue("news-image.jpg");

            await service.update(body);

            expect(mockUser.update).toHaveBeenCalledWith({
                name: body.name,
                image: "news-image.jpg"
            });
            expect(mockUser.toJSON).toHaveBeenCalled();
            expect(FileUtils.updateImage).toHaveBeenCalledWith(mockUser.image, body.image);
        });
    });

    describe("fetchByID", (): void =>
    {
        it("should return the customer on successful fetch", async (): Promise<void> =>
        {
            const body = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd" };
            (CustomerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (Customer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCustomer)
            });

            const result: ICustomer = await service.fetchById(body);

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            expect(result).toEqual(createdCustomer);
            expect(Customer.findByPk).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should return paginated customer data on successful fetch", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = {};
            const mockCustomers = {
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

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue(createdCustomer);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockCustomers);

            await service.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should return empty result if no customers match the filters", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { first_name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            const validateOutputMock = jest.spyOn(service, "validateOutput").mockReturnValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            } as unknown as IPaginatedResult<ICustomer>);

            const result: IPaginatedResult<ICustomer> = await service.fetchAll(params, options);

            expect(result).toEqual({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Customer,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });

    describe("fetchByEmail", (): void =>
    {
        it("should throw ValidationError if validation fails", async (): Promise<void> =>
        {
            const body = { email: "invalid-email" };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({
                error: { message: "Validation failed" }
            } as ValidationResult);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ValidationError);
        });

        it("should throw ServerError if fetching by email fails", async (): Promise<void> =>
        {
            const body = { email: "john.doe@example.com" };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it("should return the customer on successful fetch", async (): Promise<void> =>
        {
            const body = { email: "john.doe@example.com" };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });

            (Customer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCustomer)
            });

            await service.fetchByEmail(body);

            expect(Customer.findOne).toHaveBeenCalled();
        });

        describe("fetchByGoogleId", (): void =>
        {
            it("should throw ValidationError if validation fails", async (): Promise<void> =>
            {
                const body = { google_id: "invalid-google-id" };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                    error: { message: "Validation failed" }
                } as ValidationResult);

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ValidationError);
            });

            it("should throw ServerError if fetching by Google ID fails", async (): Promise<void> =>
            {
                const body = { google_id: "google-id-123" };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });
                (Customer.findOne as jest.Mock).mockRejectedValue(new Error("DB error"));

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
            });

            it("should return the customer on successful fetch", async (): Promise<void> =>
            {
                const body = { google_id: "google-id-123" };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });

                (Customer.findOne as jest.Mock).mockResolvedValue({
                    toJSON: jest.fn().mockReturnValue(createdCustomer)
                });

                await service.fetchByGoogleId(body);

                expect(Customer.findOne).toHaveBeenCalled();
            });

            it("should throw ServerError if no customer is found", async (): Promise<void> =>
            {
                const body = { google_id: "nonexistent-google-id" };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });
                (Customer.findOne as jest.Mock).mockResolvedValue(null);

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
            });
        });

        it("should throw ServerError if no customer is found", async (): Promise<void> =>
        {
            const body = { email: "nonexistent@example.com" };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });
    });

    describe("onboard", (): void =>
    {
        it("should throw ServerError if validation fails", async (): Promise<void> =>
        {
            const body = {
                customer: {
                    customer_id: "some-id",
                    email: "customer@example.com",
                    first_name: "John",
                    last_name: "Doe",
                    gender: "Male",
                    landline_number: "123-456-7890",
                    source_of_client: "Referral",
                    responsible_sales_agent: "Agent Name",
                    business_goals: ["Increase sales"],
                    lead_id: "lead-id"
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({
                error: { message: "Validation failed" }
            } as ValidationResult);

            await expect(service.onboard(body)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if onboarding fails", async (): Promise<void> =>
        {
            const body = {
                customer: {
                    customer_id: "some-id",
                    email: "customer@example.com",
                    first_name: "John",
                    last_name: "Doe",
                    gender: "Male",
                    landline_number: "123-456-7890",
                    source_of_client: "Referral",
                    responsible_sales_agent: "Agent Name",
                    business_goals: ["Increase sales"],
                    lead_id: "lead-id"
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({ value: body });
            jest.spyOn(service, "create").mockRejectedValue(new Error("Create failed"));

            await expect(service.onboard(body)).rejects.toThrow(ServerError);
        });

        it("should publish an event after successful onboarding", async (): Promise<void> =>
        {
            const body = {
                customer: {
                    customer_id: "some-id",
                    email: "customer@example.com",
                    first_name: "John",
                    last_name: "Doe",
                    gender: "Male",
                    landline_number: "123-456-7890",
                    source_of_client: "Referral",
                    responsible_sales_agent: "Agent Name",
                    business_goals: ["Increase sales"],
                    lead_id: "lead-id"
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({ value: body });

            jest.spyOn(service, "create").mockResolvedValue(createdCustomer);

            (RabbitManager.getInstance as jest.Mock).mockReturnValue({
                publish: jest.fn()
            });

            jest.spyOn(PostgresManager, "getInstance").mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            const result: ICustomer = await service.onboard(body);

            expect(result).toEqual(createdCustomer);
            expect(RabbitManager.getInstance().publish).toHaveBeenCalled();
        });
    });
});
