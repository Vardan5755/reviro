import Location from "@config/db/models/Location";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    LocationServiceImpl
} from "@modules/location-service/services/location/impl/LocationServiceImpl";
import {
    LocationService
} from "@modules/location-service/services/location/LocationService";
import { FileUtils } from "@utils/file/FileUtils";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";

jest.mock("@utils/pagination/app/PaginationUtils");

jest.mock("@config/db/models/Location", () =>
{
    return {
        create: jest.fn().mockResolvedValue({
            company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
            slug: "slug123",
            is_heroboard_active: true,
            image: "image_url",
            created_at: Date.now(),
            updated_at: Date.now(),
            dataValues: {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now()
            },
            toJSON: jest.fn().mockReturnValue({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now()
            })
        }),
        destroy: jest.fn().mockReturnValue({
            location_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                        slug: "slug123",
                        is_heroboard_active: true,
                        image: "image_url",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    })
                }
            ]
        ]),
        bulkCreate: jest.fn().mockResolvedValue([
            {
                company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now(),
                dataValues: {
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    slug: "slug123",
                    is_heroboard_active: true,
                    image: "image_url",
                    created_at: Date.now(),
                    updated_at: Date.now()
                },
                toJSON: jest.fn().mockReturnValue({
                    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
                    slug: "slug123",
                    is_heroboard_active: true,
                    image: "image_url",
                    created_at: Date.now(),
                    updated_at: Date.now()
                })
            }
        ])
    };
});

jest.mock("@config/db/models/Billing");

jest.mock("../../../../../../../../utils/file/FileUtils", () => ({
    FileUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@utils/logger/Log");

jest.mock("@modules/location-service/services/location/validator/LocationDataValidator", () => ({
    outputValidate: jest.fn(),
    outputArrayValidate: jest.fn(),
    outputAttributesValidate: jest.fn()
}));

const createdLocation = {
    company_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    location_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    customer_id: "394efe7c-5fb3-4b62-a955-7d3f96b983cd",
    place_id: "place123",
    google_id: "google123",
    slug: "slug123",
    is_heroboard_active: true,
    image: "image_url",
    created_at: Date.now(),
    updated_at: Date.now()
};

describe("LocationServiceImpl", (): void =>
{
    let locationService: LocationServiceImpl;

    beforeEach((): void =>
    {
        locationService = LocationServiceImpl.getInstance() as LocationServiceImpl;
    });

    describe("getInstance", (): void =>
    {
        it("should return the same instance", (): void =>
        {
            const instance1: LocationService = LocationServiceImpl.getInstance();
            const instance2: LocationService = LocationServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw an error if instantiated directly", (): void =>
        {
            expect((): LocationServiceImpl => new LocationServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe("create()", (): void =>
    {
        it("should create a location successfully", async (): Promise<void> =>
        {
            (Location.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue({
                    customer_id: "test_customer_id",
                    company_id: "test_company_id",
                    locations: [createdLocation]
                })
            });

            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);

            const result: ILocation[] = await locationService.create({
                customer_id: "test_customer_id",
                company_id: "test_company_id",
                locations: [createdLocation]
            });

            expect(Location.bulkCreate).toHaveBeenCalled();
            expect(result).toEqual(createdLocation);
        });

        it("should throw an error if location creation fails", async (): Promise<void> =>
        {
            const locationData: Partial<ILocation> = { slug: "Test Company" };
            Location.create = jest.fn().mockRejectedValue(new Error("Creation failed"));

            await expect(locationService.create(locationData)).rejects.toThrow(ServerError);
        });
    });

    describe("delete()", (): void =>
    {
        it("should delete a location successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockLocation = { image: "image.jpg", destroy: jest.fn() };
            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);
            FileUtils.deleteImage = jest.fn().mockResolvedValue(true);

            await locationService.delete(body);

            expect(FileUtils.deleteImage).toHaveBeenCalledWith("image.jpg");
            expect(mockLocation.destroy).toHaveBeenCalledWith({ force: true });
        });

        it("should throw an error if location is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if image deletion fails", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockLocation = { image: "image.jpg", destroy: jest.fn() };
            Location.findByPk = jest.fn().mockResolvedValue(mockLocation);
            FileUtils.deleteImage = jest.fn().mockRejectedValue(new Error("Delete image failed"));

            await expect(locationService.delete(body)).rejects.toThrow(TypeError);
        });
    });

    describe.skip("update()", (): void =>
    {
        it("should update a location successfully", async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                location_id: "1",
                slug: "Updated Location"
            };

            const mockLocation = {
                update: jest.fn().mockResolvedValue(body),
                toJSON: jest.fn().mockReturnValue(body),
                reload: jest.fn().mockResolvedValue(true),
                billing: {
                    update: jest.fn().mockResolvedValue(true),
                    $create: jest.fn().mockResolvedValue(true)
                }
            };

            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);
            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);
            (FileUtils.updateImage as jest.Mock).mockResolvedValue("new-image.jpg");

            await locationService.update(body);

            expect(Location.findByPk).toHaveBeenCalled();

            expect(mockLocation.update).toHaveBeenCalledWith(body);

            expect(mockLocation.reload).toHaveBeenCalled();
        });

        it("should throw an error if location update fails", async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                location_id: "1",
                slug: "Updated location"
            };
            Location.findByPk = jest.fn().mockRejectedValue(new Error("Update failed"));

            await expect(locationService.update(body)).rejects.toThrow(ServerError);
        });

        it("should throw an error if location is not found", async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                location_id: "1",
                slug: "Updated Company"
            };
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.update(body)).rejects.toThrow(ServerError);
        });
    });

    describe("fetchById()", (): void =>
    {
        it("should fetch a location by ID successfully", async (): Promise<void> =>
        {
            const body = { id: "1" };
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: "Test Company"
                })
            };
            jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);
            Location.findByPk = jest.fn().mockResolvedValue(mockLocation);

            await locationService.fetchById(body);

            expect(Location.findByPk).toHaveBeenCalled();
        });

        it("should throw an error if location is not found", async (): Promise<void> =>
        {
            const body = { id: "1" };
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.fetchById(body)).rejects.toThrow(ServerError);
        });
    });

    describe("fetchAll()", (): void =>
    {
        it("should fetch all locations successfully", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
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

            const validateOutputMock = jest.spyOn(locationService, "validateOutput").mockReturnValue(createdLocation);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockUser);

            await locationService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it("should throw an error if fetching locations fails", async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: "Nonexistent" } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: "Nonexistent" } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            const validateOutputMock = jest.spyOn(locationService, "validateOutput").mockReturnValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            } as unknown as IPaginatedResult<ILocation>);

            const result: IPaginatedResult<ILocation> = await locationService.fetchAll(params, options);

            expect(result).toEqual({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            expect(validateOutputMock).toHaveBeenCalled();

            expect(PaginationUtils.paginate).toHaveBeenCalledWith(
                Location,
                expect.objectContaining({ page: 1, size: 10 }),
                expect.objectContaining({ where: { first_name: "Nonexistent" } })
            );
        });
    });
});
