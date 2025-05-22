import {ValidationTypes} from '@common/io/enum/ResponseTypes';
import {IById} from '@common/io/ICustomService';
import Billing from '@config/db/models/Billing';
import Company from '@config/db/models/Company';
import Subscription from '@config/db/models/Subscription';
import {InstantiationError} from '@errors/InstantiationError';
import {ServerError} from '@errors/ServerError';
import {ValidationError} from '@errors/ValidationError';
import {CompanyService} from '@modules/company-service/services/company/CompanyService';
import {CompanyServiceImpl} from '@modules/company-service/services/company/impl/CompanyServiceImpl';
import {CompanyDataValidator} from '@modules/company-service/services/company/validator/CompanyDataValidator';
import {ICompany} from '@modules/company-service/services/io/ICompany';
import {IBilling} from '@modules/payment-service/services/io/IBilling';
import {ISubscription} from '@modules/payment-service/services/io/ISubscription';
import {FileUtils} from '@utils/image/FileUtils';
import {IPaginatedResult} from '@utils/pagination/app/io/IPagination';
import {PaginationUtils} from '@utils/pagination/app/PaginationUtils';
import {ValidationResult} from 'joi';
import {CacheKeys} from "../../../../../../../../common/io/enum/CacheKeys";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Company", () => {
    const company = {
        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        customer_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
        website: "https://businesssolutions.com",
        nature_of_business: "Business",
        size: "size2",
        image: "bbb",
        name: "Example Company",
        address: "123 Main St, City, Country",
        created_at: 1733555396353,
        updated_at: 1733555396353
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...company,
            dataValues: {
                ...company
            },
            toJSON: jest.fn().mockReturnValue({
                ...company
            })
        }),
        build: jest.fn().mockResolvedValue({
            ...company,
            dataValues: {
                ...company
            },
            toJSON: jest.fn().mockReturnValue({
                ...company
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...company
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...company
            })
        }),
        destroy: jest.fn().mockReturnValue({
            company_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...company
                    })
                }
            ]
        ])
    };
});

jest.mock("@config/db/models/Billing");

jest.mock("@utils/image/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn()
    })
}));

const createdCompany: ICompany = {
    company_id: "company123",
    customer_id: "customer123",
    payment_method_id: "paymentMethod123",
    stripe_subscription_id: "1234",
    payment_method_last_4: "1234",
    payment_method_type: "PaymentMethod",
    stripe_account: "reviro",
    image: "image_url",
    name: "Test Company",
    website: "https://testcompany.com",
    size: "medium",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("CompanyServiceImpl", (): void => {
    let companyService: CompanyServiceImpl;
    let result: ICompany;
    beforeEach((): void => {
        companyService = CompanyServiceImpl.getInstance() as CompanyServiceImpl;
    });

    it("should throw ValidationError if validation fails", (): void => {
        const invalidCompanyData = {};

        jest.spyOn(CompanyDataValidator, "outputValidate").mockReturnValue({
            error: {
                message: "Invalid bulk data",
                name: "ValidationError",
                isJoi: false,
                details: [],
                annotate: (): string => "Detailed error message",
                _original: undefined
            },
            value: null
        });

        expect((): void => {
            companyService.validateOutput(invalidCompanyData, ValidationTypes.SINGLE);
        }).toThrow(ValidationError);

        expect(CompanyDataValidator.outputValidate).toHaveBeenCalledWith(invalidCompanyData);
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: CompanyService = CompanyServiceImpl.getInstance();
            const instance2: CompanyService = CompanyServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): CompanyServiceImpl => new CompanyServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });

    describe("create()", (): void => {
        it("should create a company successfully", async (): Promise<void> => {
            (Company.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCompany)
            });

            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);

            result = await companyService.create(createdCompany);

            expect(Company.create).toHaveBeenCalled();
            expect(result).toEqual(createdCompany);
        });

        it("should throw an error if company creation fails", async (): Promise<void> => {
            const companyData: Partial<ICompany> = {name: "Test Company"};
            Company.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(companyService.create(companyData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void => {
        const body = {id: "1"};
        const mockCompany = {image: "image.jpg", destroy: jest.fn()};

        it("should delete a company successfully", async (): Promise<void> => {
            (Company.findByPk as jest.Mock).mockResolvedValue(mockCompany);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            await companyService.delete(body);

            expect(FileUtils.deleteImage).toHaveBeenCalledWith("image.jpg");
            expect(mockCompany.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if company is not found", async (): Promise<void> => {
            Company.findByPk = jest.fn().mockResolvedValue(null);

            await expect(companyService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should handle error during company destruction and throw a ServerError with the correct message", async (): Promise<void> => {
            Company.findByPk = jest.fn().mockResolvedValue(mockCompany);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            const mockError = new Error("Failed to destroy company");
            mockCompany.destroy = jest.fn().mockRejectedValue(mockError);

            const expectedErrorMessage = `Failed to delete company images with error:  ${mockError.message}`;

            await expect(companyService.delete(body)).rejects.toThrow(ServerError);
            await expect(companyService.delete(body)).rejects.toThrow(
                expect.objectContaining({
                    message: expectedErrorMessage,
                    code: ServerError.INTERNAL
                })
            );

            expect(FileUtils.deleteImage).toHaveBeenCalledWith("image.jpg");
            expect(mockCompany.destroy).toHaveBeenCalledWith();
        });

        it("should throw an error if finding the company fails", async (): Promise<void> => {
            const errorMessage = "Database connection error";
            Company.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(companyService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete company with error:  ${errorMessage}`)
            );
        });
    });

    describe("update()", (): void => {
        const body: Partial<ICompany> = {
            company_id: "1",
            name: "Updated Company"
        };

        it("should update a company successfully", async (): Promise<void> => {
            const mockCompany = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true),
                billing: {
                    update: jest.fn().mockResolvedValue(true),
                    $create: jest.fn().mockResolvedValue(true)
                }
            };

            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);
            (Company.findByPk as jest.Mock).mockResolvedValue(mockCompany);

            await companyService.update(body);

            expect(Company.findByPk).toHaveBeenCalled();

            expect(mockCompany.update).toHaveBeenCalled();
        });

        it("should throw an error if company update fails", async (): Promise<void> => {
            Company.findByPk = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(companyService.update(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if company is not found", async (): Promise<void> => {
            Company.findByPk = jest.fn().mockResolvedValue(null);

            await expect(companyService.update(body)).rejects.toThrow(ServerError);
        });
    });

    describe("createSelf()", (): void => {
        const body: Partial<ICompany> = {
            company_id: "company123",
            customer_id: "customer123",
            name: "Self Created Company",
            website: "https://selfcreated.com",
            size: "medium"
        };

        it("should create a company successfully", async (): Promise<void> => {
            (Company.create as jest.Mock).mockResolvedValue({
                ...body,
                toJSON: jest.fn().mockReturnValue({
                    ...body
                })
            });

            jest.spyOn(companyService, "validateOutput").mockReturnValue({
                ...createdCompany
            });

            result = await companyService.createSelf(body);

            expect(Company.create).toHaveBeenCalledWith(body, {});
            expect(result).toEqual(createdCompany);
        });

        it("should throw a ServerError if company creation fails", async (): Promise<void> => {
            Company.create = jest.fn().mockRejectedValue(new Error("Failed to self-create company"));

            await expect(companyService.createSelf(body)).rejects.toThrow(
                new ServerError(
                    ServerError.INTERNAL,
                    "Failed to self create company with error:  Failed to self-create company"
                )
            );
        });
    });

    describe("addPaymentMethod", (): void => {
        const validCompanyData = {stripe_subscription_id: "stripe-id-123"};

        const validation = {
            error: null,
            value: validCompanyData
        };

        it("should throw ValidationError if validation fails", async (): Promise<void> => {
            const invalidCompanyData = {};

            const validationError: ValidationResult = {
                error: {
                    isJoi: true,
                    details: [],
                    annotate: (): string => "",
                    _original: invalidCompanyData,
                    message: "Invalid company data"
                } as any,
                value: null
            };

            jest.spyOn(CompanyDataValidator, "validateAddPaymentMethod").mockReturnValue(validationError);

            await expect(companyService.addPaymentMethod(invalidCompanyData))
                .rejects
                .toThrow(new ValidationError(ValidationError.INPUT, "Invalid company data"));
        });

        it("should return updated company if company is found and updated", async (): Promise<void> => {
            const validation = {
                error: null,
                value: createdCompany
            };

            jest.spyOn(CompanyDataValidator, "validateAddPaymentMethod").mockReturnValue(validation);

            const mockCompany = {
                id: "1",
                stripe_id: "stripe-id-123",
                payment_method: "Old Payment Method",
                update: jest.fn().mockResolvedValue(true),
                toJSON: jest.fn().mockReturnValue(createdCompany)
            };

            jest.spyOn(Company, "findByPk").mockResolvedValue(mockCompany as any);

            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);

            result = await companyService.addPaymentMethod(createdCompany);

            expect(result).toEqual(createdCompany);

            expect(mockCompany.update).toHaveBeenCalled();
        });

        it("should throw ServerError if database query fails", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateAddPaymentMethod").mockReturnValue(validation);

            jest.spyOn(Company, "findByPk").mockRejectedValue(new Error("Database error"));

            await expect(companyService.addPaymentMethod(validCompanyData)).rejects.toThrow(ServerError);
        });

        it("should throw ServerError if company with given stripe_id is not found", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateAddPaymentMethod").mockReturnValue(validation);

            jest.spyOn(Company, "findByPk").mockResolvedValue(null);

            await expect(companyService.addPaymentMethod(validCompanyData)).rejects.toThrow(ServerError);
        });
    });

    describe("updateAssociatedEntities", (): void => {
        let mockUpdatedCompany: any;
        let mockBilling: IBilling;
        let mockUpdatedValues: Partial<ICompany>;
        let mockSubscription: ISubscription;
        let mockOptions: any;

        beforeEach((): void => {
            mockUpdatedCompany = {
                company_id: 1,
                customer_id: 1,
                billing: null,
                reload: jest.fn(),
                $create: jest.fn()
            };
            mockBilling = {
                billing_id: "1234",
                company_id: "1234",
                customer_id: "1234",
                street: "street",
                city: "city",
                country: "country",
                postcode: "postcode"
            };

            mockSubscription = {
                duration: 123123120,
                trial_duration: 123123120,
                start_date: Date.now(),
                licence_fee: 123,
                price_id: "1234",
                currency: "currency currency",
                social_contribution_fee: "contribution fee",
                licence_billing_cycle: "123"
            };
            mockUpdatedValues = {};
            mockOptions = {transaction: "mockTransaction"};
        });

        it("should update billing when billing is provided and company has billing", async (): Promise<void> => {
            mockUpdatedCompany.billing = {update: jest.fn()};
            await companyService["updateAssociatedEntities"](mockUpdatedCompany, mockBilling, mockSubscription, mockUpdatedValues, mockOptions);

            expect(mockUpdatedCompany.billing.update).toHaveBeenCalledWith(mockBilling, {transaction: mockOptions.transaction});
            expect(mockUpdatedCompany.reload).toHaveBeenCalledWith({
                include: [
                    Billing,
                    Subscription
                ],
                transaction: mockOptions.transaction
            });
        });

        it("should create billing when billing is provided and company does not have billing", async (): Promise<void> => {
            await companyService["updateAssociatedEntities"](mockUpdatedCompany, mockBilling, mockSubscription, mockUpdatedValues, mockOptions);

            expect(mockUpdatedCompany.$create).toHaveBeenCalledWith("billing", expect.objectContaining({
                company_id: mockUpdatedCompany.company_id,
                customer_id: mockUpdatedCompany.customer_id,
                ...mockBilling
            }), {transaction: mockOptions.transaction, returning: true});
            expect(mockUpdatedCompany.reload).toHaveBeenCalledWith({
                include: [
                    Billing,
                    Subscription
                ],
                transaction: mockOptions.transaction
            });
        });

        it("should update subscription when subscription is provided and company has a subscription", async (): Promise<void> => {
            mockUpdatedCompany.subscription = {update: jest.fn()};

            await companyService["updateAssociatedEntities"](mockUpdatedCompany, mockBilling, mockSubscription, mockUpdatedValues, mockOptions);

            expect(mockUpdatedCompany.subscription.update).toHaveBeenCalledWith(mockSubscription, {
                transaction: mockOptions.transaction,
                returning: true
            });

            expect(mockUpdatedCompany.reload).toHaveBeenCalledWith({
                include: [
                    Billing,
                    Subscription
                ],
                transaction: mockOptions.transaction
            });
        });

        it("should throw a ServerError when an error occurs in the try block", async (): Promise<void> => {
            mockUpdatedCompany.billing = {update: jest.fn().mockRejectedValue(new Error("Update failed"))};

            await expect(companyService["updateAssociatedEntities"](mockUpdatedCompany, mockBilling, mockSubscription, mockUpdatedValues, mockOptions))
                .rejects
                .toThrow(
                    new ServerError(
                        ServerError.INTERNAL,
                        "Failed to update company associated entities with error:  Update failed"
                    )
                );
        });

        it("should update image when image is provided in updatedValues", async (): Promise<void> => {
            const mockUpdatedImage = "new-image-url";
            mockUpdatedValues.image = "new-image-url";


            await companyService["updateAssociatedEntities"](mockUpdatedCompany, mockBilling, mockSubscription, mockUpdatedValues, mockOptions);

            expect(FileUtils.deleteImage).toHaveBeenCalled();
            expect(mockUpdatedValues.image).toBe(mockUpdatedImage);
        });
    });

    describe("fetchByStripeId()", (): void => {
        const body: Partial<IById> = {stripe_customer_id: "stripe123"};

        it("should fetch a company by stripe_id successfully", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateFetchByStripeId").mockReturnValue({
                error: null,
                value: {stripe_customer_id: "stripe123"}
            });

            const sequelizeCompanyMock = {
                ...createdCompany,
                toJSON: jest.fn().mockReturnValue(createdCompany)
            };

            (Company.findOne as jest.Mock).mockResolvedValue(sequelizeCompanyMock);

            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);

            result = await companyService.fetchByStripeId(body);

            expect(Company.findOne).toHaveBeenCalledWith({
                where: {stripe_customer_id: "stripe123"}
            });
            expect(result).toEqual(createdCompany);
        });

        it("should throw a ValidationError if validation fails", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateFetchByStripeId").mockReturnValue({
                error: {
                    message: "Invalid stripe_id",
                    name: "ValidationError",
                    isJoi: false,
                    details: [],
                    annotate: function (): string {
                        throw new Error("Function not implemented.");
                    },
                    _original: undefined
                },
                value: undefined
            });

            await expect(companyService.fetchByStripeId(body)).rejects.toThrow(
                new ValidationError(ValidationError.INPUT, "Invalid stripe_id")
            );
        });

        it("should throw a ServerError if company is not found", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateFetchByStripeId").mockReturnValue({
                error: null,
                value: {stripe_customer_id: "stripe999"}
            });

            (Company.findOne as jest.Mock).mockResolvedValue(null);

            await expect(companyService.fetchByStripeId(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Company with stripe ID stripe999 not found.")
            );
        });

        it("should throw a ServerError if database query fails", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateFetchByStripeId").mockReturnValue({
                error: null,
                value: {stripe_customer_id: "stripe123"}
            });

            const errorMessage = "Database query failed";
            (Company.findOne as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(companyService.fetchByStripeId(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to add payment method with error:  ${errorMessage}`)
            );
        });

        it("should return null if company is not found and shouldThrow is false", async (): Promise<void> => {
            jest.spyOn(CompanyDataValidator, "validateFetchByStripeId").mockReturnValue({
                error: null,
                value: {stripe_customer_id: "stripe999"}
            });

            (Company.findOne as jest.Mock).mockResolvedValue(null);

            const result: ICompany = await companyService.fetchByStripeId({stripe_customer_id: "stripe999"}, {}, false);

            expect(result).toBeNull();
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ICompany = createdCompany;
            const cacheKey = `${CacheKeys.COMPANY}:${body.stripe_customer_id}:options=${companyService["cacheUtils"].serializeCacheKeyOptions({})}`;
            jest.spyOn(CompanyDataValidator, "validateFetchByStripeId").mockReturnValue({
                error: null,
                value: {stripe_customer_id: "stripe123"}
            });

            jest.spyOn(companyService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ICompany = await companyService.fetchByStripeId(body);

            expect(result).toEqual(cachedUser);
            expect(companyService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchById()", (): void => {
        const body = {id: "1"};

        it("should fetch a company by ID successfully", async (): Promise<void> => {
            const mockCompany = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    name: "Test Company"
                })
            };
            jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);
            Company.findByPk = jest.fn().mockResolvedValue(mockCompany);

            await companyService.fetchById(body);

            expect(Company.findByPk).toHaveBeenCalled();
        });

        it("should throw an internal server error if fetching company fails", async (): Promise<void> => {
            Company.findByPk = jest.fn().mockRejectedValue(new Error("Database error"));

            await expect(companyService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to get company by id with error:  Database error")
            );
        });

        it("should throw an error if company is not found", async (): Promise<void> => {
            Company.findByPk = jest.fn().mockResolvedValue(null);

            await expect(companyService.fetchById(body)).rejects.toThrow(ServerError);
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: ICompany = createdCompany;
            const cacheKey = `${CacheKeys.COMPANY}:${body.id}:options=${companyService["cacheUtils"].serializeCacheKeyOptions({})}`;

            jest.spyOn(companyService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: ICompany = await companyService.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(companyService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });

    describe("fetchAll()", (): void => {
        const params = {page: 1, size: 10};
        const options = {};
        const pages = {
            rows: [],
            count: 0,
            page: 1,
            totalPages: 0
        };

        it("should fetch all companies successfully", async (): Promise<void> => {
            const mockCompany = {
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

            const validateOutputMock = jest.spyOn(companyService, "validateOutput").mockReturnValue(createdCompany);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockCompany);

            await companyService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an internal server error if fetching companies fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database error"));

            await expect(companyService.fetchAll(params, options)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to get all companies with error:  Database error")
            );
        });

        it("should throw an error if fetching companies fails", async (): Promise<void> => {
            const options = {where: {first_name: "Nonexistent"}};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(pages);

            const validateOutputMock = jest.spyOn(companyService, "validateOutput").mockReturnValue(pages as unknown as IPaginatedResult<ICompany>);

            const result: IPaginatedResult<ICompany> = await companyService.fetchAll(params, options);

            expect(result).toEqual(pages);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Company,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({where: {first_name: "Nonexistent"}})
            );
        });
    });
});
