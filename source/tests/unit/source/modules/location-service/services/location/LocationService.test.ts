import { IById } from "@common/io/ICustomService";
import { ILocation } from "@modules/location-service/services/io/ILocation";
import {
    LocationService
} from "@modules/location-service/services/location/LocationService";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { FindOptions } from "sequelize";

const mockCreate = jest.fn();
const mockUpdate = jest.fn();
const mockFetchById = jest.fn();
const mockFetchAll = jest.fn();

describe("LocationService", (): void =>
{
    let locationService: LocationService;

    beforeEach((): void =>
    {
        locationService = {
            create: mockCreate,
            update: mockUpdate,
            fetchById: mockFetchById,
            fetchAll: mockFetchAll
        } as unknown as LocationService;
    });

    describe("create", (): void =>
    {
        it("should create a location successfully", async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                company_id: "company123",
                customer_id: "customer123",
                place_id: "place123",
                google_id: "google123",
                slug: "slug123",
                is_heroboard_active: true
            };
            const options: FindOptions = {};
            const createdLocation: ILocation = {
                id: "123",
                company_id: "company123",
                customer_id: "customer123",
                name: "name123",
                place_id: "place123",
                google_id: "google123",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockCreate.mockResolvedValue(createdLocation);

            const result: ILocation[] = await locationService.create(body, options);

            expect(result).toEqual(createdLocation);
            expect(mockCreate).toHaveBeenCalledWith(body, options);
            expect(mockCreate).toHaveBeenCalledTimes(1);
        });
    });

    describe("update", (): void =>
    {
        it("should update a location successfully", async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                company_id: "company123",
                customer_id: "customer123",
                place_id: "place123",
                google_id: "google123",
                slug: "slug123",
                is_heroboard_active: true
            };
            const options: FindOptions = { where: { id: "123" } };
            const updatedLocation: ILocation = {
                id: "123",
                company_id: "company123",
                customer_id: "customer123",
                name: "name123",
                place_id: "place123",
                google_id: "google123",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockUpdate.mockResolvedValue(updatedLocation);

            const result: ILocation = await locationService.update(body, options);

            expect(result).toEqual(updatedLocation);
            expect(mockUpdate).toHaveBeenCalledWith(body, options);
            expect(mockUpdate).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchById", (): void =>
    {
        it("should fetch a location by id", async (): Promise<void> =>
        {
            const params: Partial<IById> = { id: "123" };
            const location: ILocation = {
                id: "123",
                company_id: "company123",
                customer_id: "customer123",
                name: "name123",
                place_id: "place123",
                google_id: "google123",
                slug: "slug123",
                is_heroboard_active: true,
                image: "image_url",
                created_at: Date.now(),
                updated_at: Date.now()
            };

            mockFetchById.mockResolvedValue(location);

            const result: ILocation = await locationService.fetchById(params);

            expect(result).toEqual(location);
            expect(mockFetchById).toHaveBeenCalledWith(params);
            expect(mockFetchById).toHaveBeenCalledTimes(1);
        });
    });

    describe("fetchAll", (): void =>
    {
        it("should fetch all locations with pagination", async (): Promise<void> =>
        {
            const params = {};
            const options: FindOptions = {};
            const paginatedResult: IPaginatedResult<ILocation> = {
                data: [
                    {
                        id: "123",
                        company_id: "company123",
                        customer_id: "customer123",
                        name: "name123",
                        place_id: "place123",
                        google_id: "google123",
                        slug: "slug123",
                        is_heroboard_active: true,
                        image: "image_url",
                        created_at: Date.now(),
                        updated_at: Date.now()
                    }
                ],
                pages: {
                    current: 1,
                    next: 1,
                    prev: 1,
                    hasNext: true,
                    hasPrev: true,
                    total_pages: 3,
                    total_items: 3
                }
            };

            mockFetchAll.mockResolvedValue(paginatedResult);

            const result: IPaginatedResult<ILocation> = await locationService.fetchAll(params, options);

            expect(result).toEqual(paginatedResult);
            expect(mockFetchAll).toHaveBeenCalledWith(params, options);
            expect(mockFetchAll).toHaveBeenCalledTimes(1);
        });
    });
});
