import Shipping from "@config/db/models/Shipping";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { IShipping } from "@modules/payment-service/services/io/IShipping";
import { ShippingServiceImpl } from "@modules/payment-service/services/shipping/impl/ShippingServiceImpl";
import { ShippingService } from "@modules/payment-service/services/shipping/ShippingService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { IDeleteBody } from "@common/io/ICustomService";
import { ShippingDataValidator } from "@modules/payment-service/services/shipping/validator/ShippingDataValidator";
import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { ValidationError } from "@errors/ValidationError";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Shipping", () =>
{
    const billing: IShipping = {
        shipping_id: "123",
        company_id: "company123",
        customer_id: "customer123",
        street:"street",
        city:"city",
        country:"country",
        postcode:"asd",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...billing,
            dataValues: {
                ...billing
            },
            toJSON: jest.fn().mockReturnValue({
                ...billing
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...billing
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...billing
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
                        ...billing
                    })
                }
            ]
        ])
    };
});

const createdShipping: IShipping = {
    shipping_id: "123",
    company_id: "company123",
    customer_id: "customer123",
    street:"street",
    city:"city",
    country:"country",
    postcode:"asd",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("ShippingServiceImpl", (): void =>
{
    let billingService: ShippingServiceImpl;
    const errorMessage = "Database error";
    const body = { id: "1" };
    const mockBilling = [
        {
            toJSON: jest.fn().mockReturnValue({
                billing_id: "123",
                company_id: "company123",
                customer_id: "customer123",
                street:"street",
                city:"city",
                country:"country",
                postcode:"asd",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }
    ];
    beforeEach((): void =>
    {
        billingService = ShippingServiceImpl.getInstance() as ShippingServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: ShippingService = ShippingServiceImpl.getInstance();
            const instance2: ShippingService = ShippingServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): ShippingServiceImpl => new ShippingServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void =>
    {
        const mockNgo = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com" };

        const mockValidationResult = {
            error: null,
            value: mockNgo
        };

        const spy = jest.spyOn(ShippingDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = billingService.validateOutput(mockNgo, ValidationTypes.SINGLE);

        expect(result).toEqual(mockNgo);

        expect(spy).toHaveBeenCalledWith(mockNgo);

        spy.mockRestore();
    });

    it("should throw a ValidationError if output validation fails", (): void =>
    {
        const mockNgo = { id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com" };

        const mockValidationResult = {
            error: { message: "Invalid data" },
            value: null
        } as any;

        const spy = jest.spyOn(ShippingDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        expect(() => billingService.validateOutput(mockNgo, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data")
        );

        expect(spy).toHaveBeenCalledWith(mockNgo);

        spy.mockRestore();
    });

    describe("fetchById()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Shipping.findByPk = jest.fn().mockResolvedValue(null);

            await expect(billingService.fetchById(body)).rejects.toThrow(`Shipping with ID ${body.id} not found.`);
        });

        it("should fetch a ngo by ID successfully", async (): Promise<void> =>
        {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdShipping);
            Shipping.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await billingService.fetchById(body);

            expect(Shipping.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> =>
        {
            Shipping.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(billingService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get shipping by id with error:  ${errorMessage}`)
            );
        });

        it("should throw a ServerError if ngo with the given ID does not exist", async (): Promise<void> =>
        {
            Shipping.findByPk = jest.fn().mockResolvedValue(null);

            await expect(billingService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Shipping with ID 1 not found.")
            );
        });
    });

    describe("fetchByLocationId()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            Shipping.findOne = jest.fn().mockResolvedValue(null);

            await expect(billingService.fetchByLocationId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Shipping with location ID ${body.id} not found.`)
            );
        });

        it("should fetch a ngo by Location ID successfully", async (): Promise<void> =>
        {
            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdShipping);

            Shipping.findOne = jest.fn().mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(mockBilling)
            });

            await billingService.fetchByLocationId(body);

            expect(Shipping.findOne).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> =>
        {
            Shipping.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(billingService.fetchByLocationId(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get shipping by location id with error:  ${errorMessage}`)
            );
        });
    });

    describe("create()", (): void =>
    {
        const mockNgo = {
            location_id: "test_location_id",
            company_id: "test_company_id",
            user_id: "test_user_id"
        };
        it("should create a ngo successfully", async (): Promise<void> =>
        {
            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdShipping);

            const result: IShipping = await billingService.create({
                ...mockNgo
            });

            expect(Shipping.create).toHaveBeenCalled();
            expect(result).toEqual(createdShipping);
        });

        it("should throw an error if ngo creation fails", async (): Promise<void> =>
        {
            const ngoData: Partial<IShipping> = { company_id: "Test Company" };
            Shipping.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(billingService.create(ngoData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void =>
    {
        it("should throw an error if ngo is not found", async (): Promise<void> =>
        {
            Shipping.destroy = jest.fn().mockResolvedValue(null);

            await expect(billingService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Ngo.destroy fails", async (): Promise<void> =>
        {
            Shipping.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(billingService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed create shipping with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when ngo is deleted", async (): Promise<void> =>
        {
            const deleteCount = 1;
            Shipping.destroy = jest.fn().mockResolvedValue(deleteCount);

            const result: IDeleteBody = await billingService.delete(body);

            expect(result).toEqual({ id: "1", deleteCount });
            expect(Shipping.destroy).toHaveBeenCalledWith({ where: { shipping_id: "1" } });
        });
    });

    describe("update()", (): void =>
    {
        const body: Partial<IShipping> = {
            shipping_id: "1"
        };

        it("should update a ngo successfully", async (): Promise<void> =>
        {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdShipping);
            (Shipping.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await billingService.update(body);

            expect(Shipping.update).toHaveBeenCalled();
        });

        it("should throw an error if ngo update fails", async (): Promise<void> =>
        {
            Shipping.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(billingService.update(body)).rejects.toThrow(ServerError);
            await expect(billingService.update(body)).rejects.toThrow("Failed update shipping with error:  Update failed");
        });

        it("should throw an error if ngo with the given id is not found", async (): Promise<void> =>
        {
            const body: Partial<IShipping> = {
                id: "1"
            };
            Shipping.update = jest.fn().mockResolvedValue([
                0,
                []
            ]);

            await expect(billingService.update(body)).rejects.toThrow(ServerError);
            await expect(billingService.update(body)).rejects.toThrow("Shipping with ID 1 not found.");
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

            const validateOutputMock = jest.spyOn(billingService, "validateOutput").mockReturnValue(createdShipping);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await billingService.fetchAll(params, options);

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

            const validateOutputMock = jest.spyOn(billingService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IShipping>);

            const result: IPaginatedResult<IShipping> = await billingService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Shipping,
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

            await expect(billingService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all shippings with error:  Database connection failed"));
        });
    });
});
