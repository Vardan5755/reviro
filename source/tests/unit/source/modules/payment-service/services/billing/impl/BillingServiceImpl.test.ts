import Billing from "@config/db/models/Billing";
import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {IBilling} from "@modules/payment-service/services/io/IBilling";
import {BillingServiceImpl} from "@modules/payment-service/services/billing/impl/BillingServiceImpl";
import {BillingService} from "@modules/payment-service/services/billing/BillingService";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {IDeleteBody} from "@common/io/ICustomService";
import {BillingDataValidator} from "@modules/payment-service/services/billing/validator/BillingDataValidator";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import {ValidationError} from "@errors/ValidationError";
import {CacheKeys} from "@common/io/enum/CacheKeys";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Billing", () => {
    const billing: IBilling = {
        billing_id: "123",
        company_id: "company123",
        customer_id: "customer123",
        street: "street",
        city: "city",
        country: "country",
        postcode: "asd",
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

const createdBilling: IBilling = {
    billing_id: "123",
    company_id: "company123",
    customer_id: "customer123",
    street: "street",
    city: "city",
    country: "country",
    postcode: "asd",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("BillingServiceImpl", (): void => {
    let billingService: BillingServiceImpl;
    const errorMessage = "Database error";
    const body = {id: "1"};
    const mockBilling = [
        {
            toJSON: jest.fn().mockReturnValue({
                billing_id: "123",
                company_id: "company123",
                customer_id: "customer123",
                street: "street",
                city: "city",
                country: "country",
                postcode: "asd",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }
    ];
    beforeEach((): void => {
        billingService = BillingServiceImpl.getInstance() as BillingServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: BillingService = BillingServiceImpl.getInstance();
            const instance2: BillingService = BillingServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): BillingServiceImpl => new BillingServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockNgo = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: null,
            value: mockNgo
        };

        const spy = jest.spyOn(BillingDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = billingService.validateOutput(mockNgo, ValidationTypes.SINGLE);

        expect(result).toEqual(mockNgo);

        expect(spy).toHaveBeenCalledWith(mockNgo);

        spy.mockRestore();
    });

    it("should throw a ValidationError if output validation fails", (): void => {
        const mockNgo = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: {message: "Invalid data"},
            value: null
        } as any;

        const spy = jest.spyOn(BillingDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        expect(() => billingService.validateOutput(mockNgo, ValidationTypes.SINGLE)).toThrow(
            new ValidationError(ValidationError.OUTPUT, "Invalid data")
        );

        expect(spy).toHaveBeenCalledWith(mockNgo);

        spy.mockRestore();
    });

    describe("create()", (): void => {
        const mockNgo = {
            location_id: "test_location_id",
            company_id: "test_company_id",
            user_id: "test_user_id"
        };
        it("should create a ngo successfully", async (): Promise<void> => {
            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdBilling);

            const result: IBilling = await billingService.create({
                ...mockNgo
            });

            expect(Billing.create).toHaveBeenCalled();
            expect(result).toEqual(createdBilling);
        });

        it("should throw an error if ngo creation fails", async (): Promise<void> => {
            const ngoData: Partial<IBilling> = {company_id: "Test Company"};
            Billing.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(billingService.create(ngoData)).rejects.toThrow(ServerError);
        });
    });

    describe("update()", (): void => {
        const body: Partial<IBilling> = {
            billing_id: "1"
        };

        it("should update a ngo successfully", async (): Promise<void> => {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdBilling);
            (Billing.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await billingService.update(body);

            expect(Billing.update).toHaveBeenCalled();
        });

        it("should throw an error if ngo update fails", async (): Promise<void> => {
            Billing.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(billingService.update(body)).rejects.toThrow(ServerError);
            await expect(billingService.update(body)).rejects.toThrow("Failed update billing with error:  Update failed");
        });

        it("should throw an error if ngo with the given id is not found", async (): Promise<void> => {
            const body: Partial<IBilling> = {
                id: "1"
            };
            Billing.update = jest.fn().mockResolvedValue([
                0,
                []
            ]);

            await expect(billingService.update(body)).rejects.toThrow(ServerError);
            await expect(billingService.update(body)).rejects.toThrow("Billing with ID 1 not found.");
        });
    });

    describe("fetchById()", (): void => {
        it("should throw an error if ngo is not found", async (): Promise<void> => {
            const body = {id: "1"};
            Billing.findByPk = jest.fn().mockResolvedValue(null);

            await expect(billingService.fetchById(body)).rejects.toThrow(`Billing with ID ${body.id} not found.`);
        });

        it("should fetch a ngo by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdBilling);
            Billing.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await billingService.fetchById(body);

            expect(Billing.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> => {
            Billing.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(billingService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get billing by id with error:  ${errorMessage}`)
            );
        });

        it("should throw a ServerError if ngo with the given ID does not exist", async (): Promise<void> => {
            Billing.findByPk = jest.fn().mockResolvedValue(null);

            await expect(billingService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Billing with ID 1 not found.")
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IBilling = createdBilling;
            const cacheKey = `${CacheKeys.BILLING}:${body.id}:options=${billingService["cacheUtils"].serializeCacheKeyOptions({})}`;

            jest.spyOn(billingService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IBilling = await billingService.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(billingService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchByLocationId()", (): void => {
        it("should throw an error if ngo is not found", async (): Promise<void> => {
            Billing.findOne = jest.fn().mockResolvedValue(null);

            await expect(billingService.fetchByLocationId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Billing with location ID undefined not found.")
            );
        });

        it("should fetch a ngo by Location ID successfully", async (): Promise<void> => {
            jest.spyOn(billingService, "validateOutput").mockReturnValue(createdBilling);

            Billing.findOne = jest.fn().mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(mockBilling)
            });

            await billingService.fetchByLocationId(body);

            expect(Billing.findOne).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> => {
            Billing.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(billingService.fetchByLocationId(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get billing by location id with error:  ${errorMessage}`)
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const body = {location_id: "1"};
            const cachedUser: IBilling = createdBilling;
            const cacheKey = `${CacheKeys.BILLING}:location_${body.location_id}:options=${billingService["cacheUtils"].serializeCacheKeyOptions({})}`;

            jest.spyOn(billingService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IBilling = await billingService.fetchByLocationId(body);

            expect(result).toEqual(cachedUser);
            expect(billingService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("delete()", (): void => {
        it("should throw an error if ngo is not found", async (): Promise<void> => {
            Billing.destroy = jest.fn().mockResolvedValue(null);

            await expect(billingService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Ngo.destroy fails", async (): Promise<void> => {
            Billing.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(billingService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed create billing with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when ngo is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            Billing.destroy = jest.fn().mockResolvedValue(deleteCount);

            const result: IDeleteBody = await billingService.delete(body);

            expect(result).toEqual({id: "1", deleteCount});
            expect(Billing.destroy).toHaveBeenCalledWith({where: {billing_id: "1"}});
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const mockPaginate = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };
        const options = {where: {first_name: "Nonexistent"}};

        it("should fetch all ngos successfully", async (): Promise<void> => {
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
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            const validateOutputMock = jest.spyOn(billingService, "validateOutput").mockReturnValue(createdBilling);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await billingService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching ngos fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(billingService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IBilling>);

            const result: IPaginatedResult<IBilling> = await billingService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Billing,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });

        it("should throw a ServerError if fetching ngos fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(billingService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all billings with error:  Database connection failed"));
        });
    });
});
