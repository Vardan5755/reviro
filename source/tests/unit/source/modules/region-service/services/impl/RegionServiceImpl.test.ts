import {InstantiationError} from "@errors/InstantiationError";
import {ServerError} from "@errors/ServerError";
import {IRegion} from "@modules/region-service/services/io/IRegion";
import {RegionServiceImpl} from "@modules/region-service/services/impl/RegionServiceImpl";
import {RegionService} from "@modules/region-service/services/RegionService";
import {IPaginatedResult} from "@utils/pagination/app/io/IPagination";
import {PaginationUtils} from "@utils/pagination/app/PaginationUtils";
import {IDeleteBody} from "@common/io/ICustomService";
import {ValidationTypes} from "@common/io/enum/ResponseTypes";
import Region from "@config/db/models/Region";
import {RegionDataValidator} from "@modules/region-service/services/validator/RegionDataValidator";
import {ValidationError} from "@errors/ValidationError";
import {CacheKeys} from "../../../../../../../common/io/enum/CacheKeys";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Region", () => {
    const region = {
        region_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
        iso: "iso",
        name: "name",
        currency_code: "asd",
        currency_name: "usd",
        phone: "123",
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...region,
            dataValues: {
                ...region
            },
            toJSON: jest.fn().mockReturnValue({
                ...region
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...region
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...region
            })
        }),
        destroy: jest.fn().mockReturnValue({
            region_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...region
                    })
                }
            ]
        ])
    };
});

const createdRegion = {
    region_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    iso: "iso",
    name: "name",
    currency_code: "asd",
    currency_name: "usd",
    phone: "123",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("RegionServiceImpl", (): void => {
    let regionService: RegionServiceImpl;
    const errorMessage = "Database error";
    const body = {id: "1"};

    beforeEach((): void => {
        regionService = RegionServiceImpl.getInstance() as RegionServiceImpl;
    });

    describe("getInstance", (): void => {
        it("should return the same instance", (): void => {
            const instance1: RegionService = RegionServiceImpl.getInstance();
            const instance2: RegionService = RegionServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void => {
            expect((): RegionServiceImpl => new RegionServiceImpl((): void => {
            }, undefined)).toThrow(InstantiationError);
        });
    });

    it("should throw ValidationError if validation fails", (): void => {
        const invalidRegionData = {};

        jest.spyOn(RegionDataValidator, "outputValidate").mockReturnValue({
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
            regionService.validateOutput(invalidRegionData, ValidationTypes.SINGLE);
        }).toThrow(ValidationError);

        expect(RegionDataValidator.outputValidate).toHaveBeenCalledWith(invalidRegionData);
    });

    it("should return the validation value when output is valid", (): void => {
        const mockRegion = {
            id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "John Doe",
            email: "john.doe@example.com"
        };

        const mockValidationResult = {
            error: null,
            value: mockRegion
        };

        const spy = jest.spyOn(RegionDataValidator, "outputValidate").mockReturnValue(mockValidationResult);

        const result = regionService.validateOutput(mockRegion, ValidationTypes.SINGLE);

        expect(result).toEqual(mockRegion);

        expect(spy).toHaveBeenCalledWith(mockRegion);

        spy.mockRestore();
    });

    describe("create()", (): void => {
        const mockNgo = {
            iso: "iso",
            name: "name",
            currency_code: "asd",
            currency_name: "usd",
            phone: "123",
        };
        it("should create a region successfully", async (): Promise<void> => {
            jest.spyOn(regionService, "validateOutput").mockReturnValue(createdRegion);

            const result: IRegion = await regionService.create({
                ...mockNgo
            });

            expect(Region.create).toHaveBeenCalledWith({
                ...mockNgo
            });
            expect(result).toEqual(createdRegion);
        });

        it("should throw an error if region creation fails", async (): Promise<void> => {
            const ngoData: Partial<IRegion> = {region_id: "Test Company"};
            Region.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(regionService.create(ngoData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void => {
        it("should throw an error if region is not found", async (): Promise<void> => {
            Region.destroy = jest.fn().mockResolvedValue(null);

            await expect(regionService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if Region.destroy fails", async (): Promise<void> => {
            Region.destroy = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(regionService.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete region with error:  ${errorMessage}`)
            );
        });

        it("should return the id and deleteCount when region is deleted", async (): Promise<void> => {
            const deleteCount = 1;
            Region.destroy = jest.fn().mockResolvedValue(deleteCount);

            const result: IDeleteBody = await regionService.delete(body);

            expect(result).toEqual({id: "1", deleteCount});
            expect(Region.destroy).toHaveBeenCalledWith({where: {region_id: "1"}});
        });
    });

    describe("update()", (): void => {
        const body: Partial<IRegion> = {
            region_id: "1"
        };

        it("should update a region successfully", async (): Promise<void> => {
            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true)
            };

            jest.spyOn(regionService, "validateOutput").mockReturnValue(createdRegion);
            (Region.findByPk as jest.Mock).mockResolvedValue(mockLocation);

            await regionService.update(body);

            expect(Region.update).toHaveBeenCalled();
        });

        it("should throw an error if region update fails", async (): Promise<void> => {
            Region.update = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(regionService.update(body)).rejects.toThrow(ServerError);
            await expect(regionService.update(body)).rejects.toThrow("Failed to create region with error:  Update failed");
        });

        it("should throw an error if region with the given id is not found", async (): Promise<void> => {
            const body: Partial<IRegion> = {
                id: "1"
            };
            Region.update = jest.fn().mockResolvedValue([
                0,
                []
            ]);

            await expect(regionService.update(body)).rejects.toThrow(ServerError);
            await expect(regionService.update(body)).rejects.toThrow("Region with ID 1 not found.");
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

            const validateOutputMock = jest.spyOn(regionService, "validateOutput").mockReturnValue(createdRegion);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await regionService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching ngos fails", async (): Promise<void> => {
            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: {page: 1, size: 10},
                filters: {where: {name: "Nonexistent"}}
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockPaginate);

            const validateOutputMock = jest.spyOn(regionService, "validateOutput").mockReturnValue(mockPaginate as unknown as IPaginatedResult<IRegion>);

            const result: IPaginatedResult<IRegion> = await regionService.fetchAll(params, options);

            expect(result).toEqual(mockPaginate);

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Region,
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

            await expect(regionService.fetchAll(params, options))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, "Failed to get all regions with error:  Database connection failed"));
        });
    });

    describe("fetchById()", (): void => {

        it("should fetch a region by ID successfully", async (): Promise<void> => {
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(regionService, "validateOutput").mockReturnValue(createdRegion);
            Region.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await regionService.fetchById(body);

            expect(Region.findByPk).toHaveBeenCalled();
        });

        it("should throw a ServerError if fetching region fails", async (): Promise<void> => {
            Region.findByPk = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(regionService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get region by id with error:  ${errorMessage}`)
            );
        });

        it("should throw a ServerError if region with the given ID does not exist", async (): Promise<void> => {
            Region.findByPk = jest.fn().mockResolvedValue(null);

            await expect(regionService.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, "Region with ID 1 does not exist")
            );
        });

        it("should return the cached user if found in cache", async (): Promise<void> => {
            const cachedUser: IRegion = createdRegion;
            const cacheKey = `${CacheKeys.REGION}:${body.id}`;

            jest.spyOn(regionService["cacheUtils"], "get").mockResolvedValue(cachedUser);

            const result: IRegion = await regionService.fetchById(body);

            expect(result).toEqual(cachedUser);
            expect(regionService["cacheUtils"].get).toHaveBeenCalledWith(cacheKey);

            jest.resetAllMocks();
        });
    });
});