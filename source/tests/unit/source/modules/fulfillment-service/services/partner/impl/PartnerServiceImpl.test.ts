import Partner from "@config/db/models/Partner";
import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {IPartner} from "@modules/fulfillment-service/services/partner/io/IPartner";
import {PartnerServiceImpl} from "@modules/fulfillment-service/services/partner/impl/PartnerServiceImpl";
import {PartnerService} from "@modules/fulfillment-service/services/partner/PartnerService";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {IDeleteBody} from "@common/io/ICustomService";
import {PartnerDataValidator} from "@modules/fulfillment-service/services/partner/validator/PartnerDataValidator";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import {ValidationError} from "@errors/ValidationError";
import {RedisCacheUtils} from "@utils/cache/RedisCacheUtils";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Partner", () => {
    const partner = {
        partner_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        name: "name",
        region: "region",
        status: "active",
        type: "Partner",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...partner,
            dataValues: {
                ...partner
            },
            toJSON: jest.fn().mockReturnValue({
                ...partner
            }),
            reload: jest.fn().mockResolvedValue({...partner})
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...partner
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...partner
            })
        }),
        destroy: jest.fn().mockReturnValue({
            partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...partner
                    }),
                    reload: jest.fn().mockResolvedValue({...partner})
                }
            ]
        ])
    };
});

const createdPartner = {
    partner_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    region_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "name",
    status: "active",
    type: "Partner",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("PartnerServiceImpl", (): void => {
    let partnerService: PartnerServiceImpl;
    const errorMessage = "Database error";
    const body = {id: "1"};
    const redisInstance: RedisCacheUtils = RedisCacheUtils.getInstance()
    beforeEach((): void => {
        partnerService = PartnerServiceImpl.getInstance() as PartnerServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: PartnerService = PartnerServiceImpl.getInstance();
            const instance2: PartnerService = PartnerServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): PartnerServiceImpl => new PartnerServiceImpl((): void => {
            }, redisInstance)).toThrow(InstantiationError);
        });
    });

    it("should return the validation value when output is valid", (): void => {
        const mockPartner = {id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", name: "John Doe"};

        const mockValidationResult = {
            error: null,
            value: mockPartner
        };

        const spy = jest.spyOn(PartnerDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = partnerService.validateOutput(mockPartner, ValidationTypes.SINGLE);

        expect(result).toEqual(mockPartner);

        expect(spy).toHaveBeenCalledWith(mockPartner);

        spy.mockRestore();
    });

    it("should throw ValidationError when outputValidation has an error", (): void => {
        jest.spyOn(PartnerDataValidator, "outputValidate").mockReturnValue({
            error: {
                message: "Validation failed",
                name: "ValidationError",
                isJoi: false,
                details: [],
                annotate: function (): string {
                    throw new Error("Function not implemented.");
                },
                _original: undefined
            },
            value: null
        });

        const invalidPartner = {};

        expect(() => partnerService.validateOutput(invalidPartner, ValidationTypes.SINGLE))
            .toThrow(new ValidationError(ValidationError.OUTPUT, "Validation failed"));
    });

    describe("fetchById()", (): void => {
        it("should fetch a partner by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(partnerService, "validateOutput").mockReturnValue(createdPartner);
            Partner.findOne = jest.fn().mockResolvedValue(mockLocation);

            await partnerService.fetchById(body);

            expect(Partner.findOne).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching partner fails", async (): Promise<void> => {
            Partner.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(partnerService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get partner by id with error:  ${errorMessage}`)
            );
        });

        it("should throw a ServerError if partner with the given ID does not exist", async (): Promise<void> => {
            Partner.findOne = jest.fn().mockResolvedValue(null);

            await expect(partnerService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Partner with ID 1 does not exist")
            );
        });

        it("should return cached partner if available", async (): Promise<void> => {
            const cachedPartner = {
                id: 1,
                name: "Cached Partner"
            };

            jest.spyOn(partnerService["cacheUtils"], "get").mockResolvedValue(cachedPartner);

            const result: IPartner = await partnerService.fetchById({id: "1"});

            expect(result).toEqual(cachedPartner);
        });
        
    });

    describe("create()", (): void => {
        const mockPartner = {
            partner_id: "test_location_id"
        };

        it("should create a partner successfully", async (): Promise<void> => {
            jest.spyOn(partnerService, "validateOutput").mockReturnValue(createdPartner);

            const result: IPartner = await partnerService.create({
                ...mockPartner
            });

            expect(Partner.create).toHaveBeenCalledWith({
                ...mockPartner
            });
            expect(result).toEqual(createdPartner);
        });

        it("should throw an error if partner creation fails", async (): Promise<void> => {
            const partnerData: Partial<IPartner> = {partner_id: "Test Company"};
            Partner.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(partnerService.create(partnerData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void => {
        it("should throw an error if partner is not found", async (): Promise<void> => {
            Partner.destroy = jest.fn().mockResolvedValue(null);

            await expect(partnerService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Partner.destroy fails", async (): Promise<void> => {
            Partner.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(partnerService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete partner with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when partner is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            Partner.destroy = jest.fn().mockResolvedValue(deleteCount);

            const result: IDeleteBody = await partnerService.delete(body);

            expect(result).toEqual({id: "1", deleteCount});
            expect(Partner.destroy).toHaveBeenCalledWith({where: {partner_id: "1"}});
        });
    });

    describe("update()", (): void => {
        const body: Partial<IPartner> = {
            partner_id: "1"
        };

        it("should update a partner successfully", async (): Promise<void> => {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(partnerService, "validateOutput").mockReturnValue(createdPartner);
            (Partner.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await partnerService.update(body);

            expect(Partner.update).toHaveBeenCalled();
        });

        it("should throw NOT_FOUND error if no partner is updated", async (): Promise<void> => {
            const body: Partial<IPartner> = {
                id: "non-existent-id"
            };

            (Partner.update as jest.Mock).mockResolvedValue([0, [undefined]]);

            await expect(partnerService.update(body)).rejects.toThrow(ServerError);
            await expect(partnerService.update(body)).rejects.toThrow(`Partner with ID ${body.id} not found.`);
        });


        it("should throw an error if partner update fails", async (): Promise<void> => {
            Partner.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(partnerService.update(body)).rejects.toThrow(ServerError);
            await expect(partnerService.update(body)).rejects.toThrow("Failed to update partner with error:  Update failed");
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

        it("should fetch all partners successfully", async (): Promise<void> => {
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

            const validateOutputMock = jest.spyOn(partnerService, "validateOutput").mockReturnValue(createdPartner);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await partnerService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching partners fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(partnerService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IPartner>);

            const result: IPaginatedResult<IPartner> = await partnerService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Partner,
                expect.objectContaining({page: 1, size: 10}),
                expect.objectContaining({
                    include: expect.any(Array),
                    where: expect.objectContaining({
                        where: expect.objectContaining({name: 'Nonexistent'})
                    })
                })
            );
        });

        it("should throw a ServerError if fetching partners fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error("Database connection failed"));

            await expect(partnerService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all partners with error:  Database connection failed"));
        });
    });
});
