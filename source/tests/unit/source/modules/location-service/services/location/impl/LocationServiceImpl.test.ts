import Location from '@config/db/models/Location';
import { InstantiationError } from '@errors/InstantiationError';
import { ServerError } from '@errors/ServerError';
import { ILocation } from '@modules/location-service/services/io/ILocation';
import {
    LocationServiceImpl
} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import {
    LocationService
} from '@modules/location-service/services/location/LocationService';
import { ImageUtils } from '@utils/image/ImageUtils';
import { IPaginatedResult } from '@utils/pagination/app/io/IPagination';
import { PaginationUtils } from '@utils/pagination/app/PaginationUtils';
import {
    TemplateServiceImpl
} from "@modules/location-service/services/template/impl/TemplateServiceImpl";
import {
    LocationDataValidator
} from "@modules/location-service/services/location/validator/LocationDataValidator";
import {ValidationTypes} from "@common/io/ResponseTypes";
import {ValidationError} from "@errors/ValidationError";
import {ValidationResult} from "joi";
import Shipping from "@config/db/models/Shipping";
import Subscription from "@config/db/models/Subscription";
import LocationMetrics from "@config/db/models/LocationMetrics";
import {IShipping} from "@modules/payment-service/services/io/IShipping";
import {ISubscription} from "@modules/payment-service/services/io/ISubscription";
import {FindOptions} from "sequelize";

jest.mock('@utils/pagination/app/PaginationUtils');

jest.mock('@config/db/models/Location', () =>
{
    const location = {
        company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        customer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
        slug: 'slug123',
        is_heroboard_active: true,
        image: 'image_url',
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        create: jest.fn().mockResolvedValue({
            ...location,
            dataValues: {
                ...location
            },
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
        findOne: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...location
            })
        }),
        destroy: jest.fn().mockReturnValue({
            location_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...location
                    })
                }
            ]
        ]),
        bulkCreate: jest.fn().mockResolvedValue([
            {
                ...location,
                dataValues: {
                    ...location
                },
                toJSON: jest.fn().mockReturnValue({
                    ...location
                })
            }
        ])
    };
});

jest.mock('@config/db/PostgresManager', () => {
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            })
        }
    };
});

jest.mock('@config/db/models/Billing');

jest.mock('@utils/image/ImageUtils', () => ({
    ImageUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

jest.mock('@modules/location-service/services/location/validator/LocationDataValidator', () => ({
    LocationDataValidator: {
        outputValidate: jest.fn(),
        outputArrayValidate: jest.fn(),
        outputAttributesValidate: jest.fn()
    }
}));

const createdLocation = {
    company_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    location_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    customer_id: '394efe7c-5fb3-4b62-a955-7d3f96b983cd',
    is_initial_fetch: true,
    place_id: 'place123',
    name: 'name123',
    heroboard_name: 'heroboard_name123',
    google_id: 'google123',
    slug: 'slug123',
    is_heroboard_active: true,
    image: 'image_url',
    created_at: Date.now(),
    updated_at: Date.now()
};

describe('LocationServiceImpl', (): void =>
{
    let locationService: LocationServiceImpl;

    beforeEach((): void =>
    {
        locationService = LocationServiceImpl.getInstance() as LocationServiceImpl;
    });

    describe('getInstance', (): void =>
    {
        it('should return the same instance', (): void =>
        {
            const instance1: LocationService = LocationServiceImpl.getInstance();
            const instance2: LocationService = LocationServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it('should throw an error if instantiated directly', (): void =>
        {
            expect((): LocationServiceImpl => new LocationServiceImpl((): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    it('should throw a ValidationError if validation fails', (): void => {
        const invalidLocation = {};
        const validationErrorMessage = 'Invalid location data';


        const originalValidateMethod:(data:{}) => ValidationResult = LocationDataValidator.outputValidate;

        jest.spyOn(LocationDataValidator, 'outputValidate').mockReturnValue({
            error: {
                message: validationErrorMessage,
                name: 'ValidationError',
                isJoi: false,
                details: [],
                annotate: function (): string {
                    throw new Error('Function not implemented.');
                },
                _original: undefined
            },
            value: null
        });

        expect(():void => {
            locationService.validateOutput(invalidLocation, ValidationTypes.SINGLE);
        }).toThrow(ValidationError);
        expect(():void => {
            locationService.validateOutput(invalidLocation, ValidationTypes.SINGLE);
        }).toThrow(new ValidationError(ValidationError.OUTPUT, validationErrorMessage));

        LocationDataValidator.outputValidate = originalValidateMethod;
    });

    describe('create()', (): void =>
    {
        it('should create a location successfully', async (): Promise<void> =>
        {
            (Location.create as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue({
                    customer_id: 'test_customer_id',
                    company_id: 'test_company_id',
                    locations: [createdLocation]
                })
            });
            jest.spyOn(TemplateServiceImpl.getInstance(), 'fetchByLocationId').mockResolvedValue([]);

            jest.spyOn(locationService, 'validateOutput').mockReturnValue(createdLocation);

            const result: ILocation[] = await locationService.create({
                customer_id: 'test_customer_id',
                company_id: 'test_company_id',
                locations: [createdLocation]
            });

            expect(Location.bulkCreate).toHaveBeenCalled();
            expect(result).toEqual(createdLocation);
        });

        it('should throw an error if location creation fails', async (): Promise<void> =>
        {
            const locationData: Partial<ILocation> = { slug: 'Test Company' };
            Location.create = jest.fn().mockRejectedValue(new Error('Creation failed'));

            await expect(locationService.create(locationData)).rejects.toThrow(ServerError);
        });
    });

    describe('delete()', (): void => {
        it('should throw an error if location retrieval fails', async (): Promise<void> => {
            const body = { id: '1' };
            Location.findByPk = jest.fn().mockRejectedValue(new Error('Database error'));

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
            await expect(locationService.delete(body)).rejects.toThrow('Failed to delete location with error:  Database error');
        });

        it('should delete a location successfully', async (): Promise<void> => {
            const body = { id: '1' };
            const mockLocation = { image: 'image.jpg', destroy: jest.fn() };
            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);
            ImageUtils.deleteImage = jest.fn().mockResolvedValue(true);

            await locationService.delete(body);

            expect(ImageUtils.deleteImage).toHaveBeenCalledWith('image.jpg');
            expect(mockLocation.destroy).toHaveBeenCalledWith({ force: true });
        });

        it('should throw an error if location is not found', async (): Promise<void> => {
            const body = { id: '1' };
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
        });

        it('should throw an error if image deletion fails', async (): Promise<void> => {
            const body = { id: '1' };
            const mockLocation = { image: 'image.jpg', destroy: jest.fn() };

            Location.findByPk = jest.fn().mockResolvedValue(mockLocation);
            ImageUtils.deleteImage = jest.fn().mockRejectedValue(new Error('Delete image failed'));

            await expect(locationService.delete(body)).rejects.toThrow(ServerError);
            await expect(locationService.delete(body)).rejects.toThrow('Failed to delete customer images with error:  Delete image failed');
        });
    });

    describe('update()', (): void =>
    {
        it('should update a location successfully', async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                location_id: '1',
                slug: 'Updated Location'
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

            jest.spyOn(locationService, 'validateOutput').mockReturnValue(createdLocation);
            (Location.findByPk as jest.Mock).mockResolvedValue(mockLocation);
            (ImageUtils.updateImage as jest.Mock).mockResolvedValue('new-image.jpg');

            await locationService.update(body);

            expect(Location.findByPk).toHaveBeenCalled();

            expect(mockLocation.update).toHaveBeenCalled();
        });

        it('should throw an error if location update fails', async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                location_id: '1',
                slug: 'Updated location'
            };
            Location.findByPk = jest.fn().mockRejectedValue(new Error('Update failed'));

            await expect(locationService.update(body)).rejects.toThrow(ServerError);
        });

        it('should throw an error if location is not found', async (): Promise<void> =>
        {
            const body: Partial<ILocation> = {
                location_id: '1',
                slug: 'Updated Company'
            };
            Location.findByPk = jest.fn().mockResolvedValue(null);

            await expect(locationService.update(body)).rejects.toThrow(ServerError);
        });
    });

    describe('fetchById()', (): void => {
        it('should fetch a location by ID successfully', async (): Promise<void> => {
            const body = { id: '1' };
            const mockLocation = {
                toJSON: jest.fn().mockReturnValue({
                    id: 1,
                    slug: 'Test Company'
                })
            };
            jest.spyOn(locationService, 'validateOutput').mockReturnValue(createdLocation);
            Location.findOne = jest.fn().mockResolvedValue(mockLocation);

            await locationService.fetchById(body);

            expect(Location.findOne).toHaveBeenCalled();
        });

        it('should throw an error if location is not found', async (): Promise<void> => {
            const body = { id: '1' };
            Location.findOne = jest.fn().mockResolvedValue(null);

            await expect(locationService.fetchById(body)).rejects.toThrow(ServerError);
        });

        it('should throw an error if an exception occurs while fetching location', async (): Promise<void> => {
            const body = { id: '1' };
            const errorMessage = 'Database connection error';
            Location.findOne = jest.fn().mockRejectedValue(new Error(errorMessage));

            await expect(locationService.fetchById(body)).rejects.toThrow(ServerError);
            await expect(locationService.fetchById(body)).rejects.toThrow(`Failed to get location by id with error:  ${errorMessage}`);
        });

        it('should return null if location is not found and shouldThrow is false', async (): Promise<void> => {
            const body = { id: '1' };
            Location.findOne = jest.fn().mockResolvedValue(null);

            const result:ILocation = await locationService.fetchById(body, {}, false);

            expect(result).toBeNull();
        });
    });

    describe('fetchAll()', (): void => {
        it('should fetch all locations successfully', async (): Promise<void> => {
            const params = { page: 1, size: 10 };
            const options = {};
            const mockLocation = {
                rows: [
                    {
                        id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                        name: 'John Doe',
                        email: 'john.doe@example.com'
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

            const validateOutputMock = jest.spyOn(locationService, 'validateOutput').mockReturnValue(createdLocation);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockLocation);

            await locationService.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it('should throw an error if fetching locations fails', async (): Promise<void> => {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: 'Nonexistent' } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { name: 'Nonexistent' } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            const validateOutputMock = jest.spyOn(locationService, 'validateOutput').mockReturnValue({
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
                expect.objectContaining({ where: { first_name: 'Nonexistent' } })
            );
        });

        it('should throw an error if pagination fails', async (): Promise<void> => {
            const params = { page: 1, size: 10 };
            const options = {};

            const errorMessage = 'Database connection error';
            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error(errorMessage));

            await expect(locationService.fetchAll(params, options)).rejects.toThrow(ServerError);
            await expect(locationService.fetchAll(params, options)).rejects.toThrow(`Failed to get all locations with error:  ${errorMessage}`);
        });
    });

    describe('updateAssociatedEntities()', ():void => {
        let locationService: LocationServiceImpl;
        let mockUpdatedLocation: Location;
        let mockSubscription: ISubscription;
        let mockShipping: IShipping;
        let mockUpdatedValues: Partial<ILocation>;
        let mockOptions: FindOptions;

        beforeEach(():void => {
            locationService = LocationServiceImpl.getInstance() as LocationServiceImpl;

            mockUpdatedLocation = {
                location_id: '1',
                company_id: 'company1',
                customer_id: 'customer1',
                subscription: { update: jest.fn() } as any,
                shipping: { update: jest.fn() } as any,
                reload: jest.fn(),
                image: 'existing_image_url',
                $create: jest.fn(),
            } as any;

            mockSubscription = {
                location_id: '1',
                company_id: 'company1',
                customer_id: 'customer1',
            } as ISubscription;

            mockShipping = {
                location_id: '1',
                company_id: 'company1',
                customer_id: 'customer1',
            } as IShipping;

            mockUpdatedValues = { image: 'updated_image_url' };

            mockOptions = { transaction: 'transaction_mock' } as any;
        });

        it('should create subscription and shipping if they do not exist', async ():Promise<void> => {
            mockUpdatedLocation.subscription = null;
            mockUpdatedLocation.shipping = null;

            await locationService["updateAssociatedEntities"](mockUpdatedLocation, mockSubscription, mockShipping, mockUpdatedValues, mockOptions);

            expect(mockUpdatedLocation.$create).toHaveBeenCalledWith(
                'subscription',
                expect.objectContaining({
                    location_id: mockUpdatedLocation.location_id,
                    company_id: mockUpdatedLocation.company_id,
                    customer_id: mockUpdatedLocation.customer_id,
                    ...mockSubscription,
                }),
                expect.anything()
            );

            expect(mockUpdatedLocation.$create).toHaveBeenCalledWith(
                'shipping',
                expect.objectContaining({
                    location_id: mockUpdatedLocation.location_id,
                    company_id: mockUpdatedLocation.company_id,
                    customer_id: mockUpdatedLocation.customer_id,
                    ...mockShipping,
                }),
                expect.anything()
            );

            expect(mockUpdatedLocation.reload).toHaveBeenCalledWith(expect.objectContaining({
                include: [Shipping, Subscription, LocationMetrics],
                transaction: mockOptions.transaction
            }));

            expect(ImageUtils.updateImage).toHaveBeenCalled();
        });

        it('should update shipping if it exists', async ():Promise<void> => {
            mockUpdatedLocation.shipping = {
                update: jest.fn().mockResolvedValue([1, [mockShipping]]),
            } as any;

            await locationService["updateAssociatedEntities"](
                mockUpdatedLocation,
                mockSubscription,
                mockShipping,
                mockUpdatedValues,
                mockOptions
            );

            expect(mockUpdatedLocation.shipping.update).toHaveBeenCalledWith(
                mockShipping,
                expect.objectContaining({
                    transaction: mockOptions.transaction,
                })
            );

            expect(mockUpdatedLocation.reload).toHaveBeenCalledWith(
                expect.objectContaining({
                    include: [Shipping, Subscription, LocationMetrics],
                    transaction: mockOptions.transaction,
                })
            );
        });

        it('should throw an error if the update fails', async ():Promise<void> => {
            mockUpdatedLocation.subscription.update = jest.fn().mockRejectedValue(new Error('Update failed'));

            await expect(locationService["updateAssociatedEntities"](mockUpdatedLocation, mockSubscription, mockShipping, mockUpdatedValues, mockOptions))
                .rejects
                .toThrow(ServerError);

            await expect(locationService["updateAssociatedEntities"](mockUpdatedLocation, mockSubscription, mockShipping, mockUpdatedValues, mockOptions))
                .rejects
                .toThrow('Failed to update location associated entities with error:  Update failed');
        });
    });
});
