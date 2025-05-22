import Subscription from "@config/db/models/Subscription";
import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {ISubscription} from "@modules/payment-service/services/io/ISubscription";
import {SubscriptionServiceImpl} from "@modules/payment-service/services/subscription/impl/SubscriptionServiceImpl";
import {SubscriptionService} from "@modules/payment-service/services/subscription/SubscriptionService";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {IDeleteBody} from "@common/io/ICustomService";
import {
    SubscriptionDataValidator
} from "@modules/payment-service/services/subscription/validator/SubscriptionDataValidator";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import {ValidationError} from "@errors/ValidationError";
import {CacheKeys} from "@common/io/enum/CacheKeys";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Subscription", () => {
    const subscription: ISubscription = {
        subscription_id: "123",
        company_id: "company123",
        duration: 123,
        trial_duration: 123,
        start_date: 123,
        licence_fee: 12,
        price_id: "123",
        currency: "usd",
        social_contribution_fee: "asd",
        licence_billing_cycle: "2",
        customer_id: "customer123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...subscription,
            dataValues: {
                ...subscription
            },
            toJSON: jest.fn().mockReturnValue({
                ...subscription
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...subscription
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...subscription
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
                        ...subscription
                    })
                }
            ]
        ])
    };
});

const createdSubscription: ISubscription = {
    subscription_id: "123",
    company_id: "company123",
    duration: 123,
    trial_duration: 123,
    start_date: 123,
    licence_fee: 12,
    price_id: "123",
    currency: "usd",
    social_contribution_fee: "asd",
    licence_billing_cycle: "2",
    customer_id: "customer123",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("SubscriptionServiceImpl", (): void => {
    let subscriptionService: SubscriptionServiceImpl;
    const errorMessage = "Database error";
    const body = {id: "1"};
    beforeEach((): void => {
        subscriptionService = SubscriptionServiceImpl.getInstance() as SubscriptionServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: SubscriptionService = SubscriptionServiceImpl.getInstance();
            const instance2: SubscriptionService = SubscriptionServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): SubscriptionServiceImpl => new SubscriptionServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockNgo = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe", email: "john.doe@example.com"};

        const mockValidationResult = {
            error: null,
            value: mockNgo
        };

        const spy = jest.spyOn(SubscriptionDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = subscriptionService.validateOutput(mockNgo, ValidationTypes.SINGLE);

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

        const spy = jest.spyOn(SubscriptionDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        expect(() => subscriptionService.validateOutput(mockNgo, ValidationTypes.SINGLE)).toThrow(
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
            jest.spyOn(subscriptionService, "validateOutput").mockReturnValue(createdSubscription);

            const result: ISubscription = await subscriptionService.create({
                ...mockNgo
            });

            expect(Subscription.create).toHaveBeenCalled();
            expect(result).toEqual(createdSubscription);
        });

        it("should throw an error if ngo creation fails", async (): Promise<void> => {
            const ngoData: Partial<ISubscription> = {company_id: "Test Company"};
            Subscription.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(subscriptionService.create(ngoData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void => {
        it("should throw an error if ngo is not found", async (): Promise<void> => {
            Subscription.destroy = jest.fn().mockResolvedValue(null);

            await expect(subscriptionService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Ngo.destroy fails", async (): Promise<void> => {
            Subscription.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(subscriptionService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete subscription with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when ngo is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            Subscription.destroy = jest.fn().mockResolvedValue(deleteCount);

            const result: IDeleteBody = await subscriptionService.delete(body);

            expect(result).toEqual({id: "1", deleteCount});
            expect(Subscription.destroy).toHaveBeenCalledWith({where: {subscription_id: "1"}});
        });
    });

    describe("update()", (): void => {
        const body: Partial<ISubscription> = {
            subscription_id: "1"
        };

        it("should update a ngo successfully", async (): Promise<void> => {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(subscriptionService, "validateOutput").mockReturnValue(createdSubscription);
            (Subscription.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await subscriptionService.update(body);

            expect(Subscription.update).toHaveBeenCalled();
        });

        it("should throw an error if ngo update fails", async (): Promise<void> => {
            Subscription.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(subscriptionService.update(body)).rejects.toThrow(ServerError);
            await expect(subscriptionService.update(body)).rejects.toThrow("Failed update subscription with error:  Update failed");
        });

        it("should throw an error if ngo with the given id is not found", async (): Promise<void> => {
            const body: Partial<ISubscription> = {
                id: "1"
            };
            Subscription.update = jest.fn().mockResolvedValue([
                0,
                []
            ]);

            await expect(subscriptionService.update(body)).rejects.toThrow(ServerError);
            await expect(subscriptionService.update(body)).rejects.toThrow("Subscription with ID 1 not found.");
        });
    });

    describe("fetchByCompanyId()", (): void => {
        it("should throw an error if ngo is not found", async (): Promise<void> => {
            Subscription.findOne = jest.fn().mockResolvedValue(null);

            await expect(subscriptionService.fetchByCompanyId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Subscription with location ID 1 not found.")
            );
        });

        it("should fetch a ngo by Location ID successfully", async (): Promise<void> => {
            jest.spyOn(subscriptionService, "validateOutput").mockReturnValue(createdSubscription);

            Subscription.findOne = jest.fn().mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdSubscription)
            });

            await subscriptionService.fetchByCompanyId(body);

            expect(Subscription.findOne).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> => {
            Subscription.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(subscriptionService.fetchByCompanyId(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get subscription by company id with error:  ${errorMessage}`)
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ISubscription = createdSubscription;
            const cacheKey = `${CacheKeys.SUBSCRIPTION}:company_${body.id}`;

            jest.spyOn(subscriptionService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ISubscription = await subscriptionService.fetchByCompanyId(body);

            expect(result).toEqual(cachedUser);
            expect(subscriptionService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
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

            const validateOutputMock = jest.spyOn(subscriptionService, "validateOutput").mockReturnValue(createdSubscription);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await subscriptionService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching ngos fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(subscriptionService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<ISubscription>);

            const result: IPaginatedResult<ISubscription> = await subscriptionService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Subscription,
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

            await expect(subscriptionService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all subscriptions with error:  Database connection failed"));
        });
    });

    describe("fetchById()", (): void => {
        it("should throw an error if ngo is not found", async (): Promise<void> => {
            const body = {id: "1"};
            Subscription.findByPk = jest.fn().mockResolvedValue(null);

            await expect(subscriptionService.fetchById(body)).rejects.toThrow(`Subscription with ID ${body.id} not found.`);
        });

        it("should fetch a ngo by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(subscriptionService, "validateOutput").mockReturnValue(createdSubscription);
            Subscription.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await subscriptionService.fetchById(body);

            expect(Subscription.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching ngo fails", async (): Promise<void> => {
            Subscription.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(subscriptionService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get subscription by id with error:  ${errorMessage}`)
            );
        });

        it("should throw a ServerError if ngo with the given ID does not exist", async (): Promise<void> => {
            Subscription.findByPk = jest.fn().mockResolvedValue(null);

            await expect(subscriptionService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Subscription with ID 1 not found.")
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ISubscription = createdSubscription;
            const cacheKey = `${CacheKeys.SUBSCRIPTION}:${body.id}`;

            jest.spyOn(subscriptionService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ISubscription = await subscriptionService.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(subscriptionService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });
});
