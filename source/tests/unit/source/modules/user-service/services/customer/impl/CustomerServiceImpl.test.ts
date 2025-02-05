import { IDeleteBody } from '@common/io/ICustomService';
import Customer from '@config/db/models/Customer';
import { PostgresManager } from '@config/db/PostgresManager';
import { RabbitManager } from '@config/rabbit/RabbitManager';
import { ServerError } from '@errors/ServerError';
import { ValidationError } from '@errors/ValidationError';
import {
    CustomerServiceImpl
} from '@modules/user-service/services/customer/impl/CustomerServiceImpl';
import {
    CustomerDataValidator
} from '@modules/user-service/services/customer/validator/CustomerDataValidator';
import {ICompanyOnboarding, ICustomer, ICustomerOnboarding} from '@modules/user-service/services/io/ICustomer';
import { ImageUtils } from '@utils/image/ImageUtils';
import { IPaginatedResult } from '@utils/pagination/app/io/IPagination';
import { PaginationUtils } from '@utils/pagination/app/PaginationUtils';
import { ValidationResult } from 'joi';
import Role from '@config/db/models/Role';
import { IRoleTypes } from '@config/init/auth/AuthData';
import {InstantiationError} from "@errors/InstantiationError";
import {CustomerService} from "@modules/user-service/services/customer/CustomerService";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";
import {PasswordUtils} from "@utils/password/PasswordUtils";
import {
    CompanyServiceImpl
} from "@modules/company-service/services/company/impl/CompanyServiceImpl";
import {Transaction} from "sequelize";
import {SocketManager} from "@config/messaging/socket/SocketManager";
import {ValidationTypes} from "@common/io/ResponseTypes";
import {JWT} from "@modules/auth-service/authorization/verify/jwt/JWT";
import {Constants} from "@common/io/Constants";

jest.mock('@config/db/models/Customer');
jest.mock('@modules/user-service/services/customer/validator/CustomerDataValidator');
jest.mock('@config/rabbit/RabbitManager');

jest.mock("@modules/company-service/services/company/impl/CompanyServiceImpl", () => {
    return {
        CompanyServiceImpl: {
            getInstance: jest.fn().mockReturnValue({
                create: jest.fn(),
                createSelf:jest.fn()

            })
        }
    };
});

jest.mock('@utils/image/ImageUtils', () => ({
    ImageUtils: {
        saveEntityImages: jest.fn(),
        updateImage: jest.fn().mockResolvedValue(true),
        deleteImage: jest.fn().mockResolvedValue(true)
    }
}));

jest.mock("@modules/auth-service/authorization/verify/jwt/JWT", () => ({
    JWT:{
        generateJWT: jest.fn()
    }
}))

jest.mock('@utils/pagination/app/PaginationUtils', () => ({
    PaginationUtils: {
        paginate: jest.fn(),
        prepareFetchOptions: jest.fn()
    }
}));

jest.mock('@config/db/models/Customer', () =>
{
    const customer = {
        customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
        first_name: 'John',
        phone_number: '+37499999999',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        gender: 'Male',
        landline_number: '1234567890',
        source_of_client: 'Referral',
        responsible_sales_agent: 'Agent Smith',
        business_goals: ['Increase Revenue'],
        lead_id: 'lead_456',
        created_at: Date.now(),
        updated_at: Date.now()
    };

    return {
        findOne: jest.fn(),
        create: jest.fn().mockResolvedValue({
            toJSON: jest.fn().mockReturnValue({
                ...customer
            })
        }),
        destroy: jest.fn().mockReturnValue({
            id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
            deleteCount: 1
        }),
        update: jest.fn().mockResolvedValue([
            1,
            [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...customer
                    })
                }
            ]
        ]),
        findByPk: jest.fn().mockReturnValue({
            toJSON: jest.fn().mockReturnValue({
                ...customer
            })
        }),
        count: jest.fn(),
        findAndCountAll: jest.fn().mockResolvedValue({
            rows: [
                {
                    toJSON: jest.fn().mockReturnValue({
                        ...customer
                    })
                }
            ],
            count: 1
        })
    };
});

jest.mock('@config/db/models/Role', () =>
{
    return {
        findOne: jest.fn()

    };
});

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

const customer = {
    first_name: 'John',
    phone_number: '+37499999999',
    last_name: 'Doe',
    email: 'john.doe@example.com',
    gender: 'Male',
    landline_number: '1234567890',
    source_of_client: 'Referral',
    responsible_sales_agent: 'Agent Smith',
    business_goals: ['Increase Revenue'],
    lead_id: 'lead_456'
};

const createdCustomer = {
    customer_id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
    first_name: 'John',
    phone_number: '+37499999999',
    last_name: 'Doe',
    email: 'john.doe@example.com',
    gender: 'Male',
    landline_number: '1234567890',
    source_of_client: 'Referral',
    responsible_sales_agent: 'Agent Smith',
    business_goals: ['Increase Revenue'],
    lead_id: 'lead_456',
    created_at: Date.now(),
    updated_at: Date.now()
} as ICustomer;

describe('CustomerServiceImpl', (): void =>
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

    describe('getInstance', (): void =>
    {
        it('should return the same instance', (): void =>
        {
            const instance1: CustomerService = CustomerServiceImpl.getInstance();
            const instance2: CustomerService = CustomerServiceImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it("should throw InstantiationError if instantiated directly", (): void =>
        {
            expect((): CustomerServiceImpl => new CustomerServiceImpl(Enforce)).toThrow(InstantiationError);
        });
    });

    it("should throw ServerError if RabbitMQ publish fails", async ():Promise<void> => {
        jest.spyOn(JWT, "generateJWT").mockReturnValue("mock_access_token");

        jest.spyOn(RabbitManager, "getInstance").mockReturnValue({
            publish: jest.fn().mockRejectedValue(new Error("RabbitMQ error")),
        } as unknown as RabbitManager);


        const customer = {
            customer_id: "123",
            email: "test@example.com",
            first_name: "John",
            last_name: "Doe",
            password: "hashed_password"
        } as any;

        await expect(service["publishCustomerOnboardedEvent"](customer)).rejects.toThrow(ServerError);

        await expect(service["publishCustomerOnboardedEvent"](customer)).rejects.toThrow(
            "Failed to publish customer onboarded event: RabbitMQ error"
        );
    });

    describe('create', (): void =>
    {
        it('should throw ServerError if customer creation fails', async (): Promise<void> =>
        {
            const body = { email: 'test@example.com' };
            (CustomerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.create as jest.Mock).mockRejectedValue(new Error('DB error'));

            await expect(service.create(body)).rejects.toThrow(ServerError);
        });

        it('should return the created customer on success', async (): Promise<void> =>
        {
            const mockCustomerInstance = {
                toJSON: jest.fn().mockReturnValue(createdCustomer),
                $set: jest.fn().mockResolvedValue(undefined)
            };

            (CustomerDataValidator.validateCreateRequestBody as jest.Mock).mockReturnValue({ value: customer });
            (Customer.create as jest.Mock).mockResolvedValue(mockCustomerInstance);

            const mockRoleInstance = { id: 1, name: IRoleTypes.Customer };
            (Role.findOne as jest.Mock).mockResolvedValue(mockRoleInstance);

            const mockTransaction = {
                rollback: jest.fn(),
                commit: jest.fn(),
            };

            jest.spyOn(PostgresManager, 'getInstance').mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            jest.spyOn(service, 'validateOutput').mockReturnValue(createdCustomer);

            const result: ICustomer = await service.create(customer);

            expect(result).toEqual(createdCustomer);
            expect(Customer.create).toHaveBeenCalled();
            expect(mockCustomerInstance.$set).toHaveBeenCalledWith(
                'roles',
                [{ id: 1, name: 'Customer' }],
                expect.objectContaining({
                    transaction: expect.any(Object),
                })
            );
        });
    });

    describe('delete', (): void =>
    {
        it('should throw ServerError if no customer is deleted', async (): Promise<void> =>
        {
            const body = { id: '123' };
            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.destroy as jest.Mock).mockResolvedValue(0);

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it('should throw ServerError if deletion fails', async (): Promise<void> =>
        {
            const body = { id: '123' };
            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.destroy as jest.Mock).mockRejectedValue(new Error('DB error'));

            await expect(service.delete(body)).rejects.toThrow(ServerError);
        });

        it('should return delete count and ID on successful deletion', async (): Promise<void> =>
        {
            const body = { id: '123' };
            const mockUser = {
                id: '123',
                image: 'image.jpg',
                destroy: jest.fn().mockResolvedValue(1)
            };

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            const result: IDeleteBody = await service.delete(body);

            expect(result).toEqual({ id: '123' });
            expect(mockUser.destroy).toHaveBeenCalledWith({ force: true });
        });

        it('should throw ServerError if Customer.findByPk fails', async (): Promise<void> => {
            const body = { id: '123' };

            const errorMessage = 'Database connection error';
            (Customer.findByPk as jest.Mock).mockRejectedValue(new Error(errorMessage));

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });

            await expect(service.delete(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to delete customer with error:  ${errorMessage}`)
            );
        });

        it('should throw ServerError if customer is not found', async (): Promise<void> => {
            const body = { id: '123' };

            (Customer.findByPk as jest.Mock).mockResolvedValue(null);

            (CustomerDataValidator.validateDeleteRequestBody as jest.Mock).mockReturnValue({ value: body });

            await expect(service.delete(body)).rejects.toThrow(
                new ServerError(ServerError.NOT_FOUND, `Customer with ID ${body.id} not found.`)
            );
        });
    });

    describe("createAssociationsSelf", ():void => {
        let mockTransaction: Transaction;

        beforeEach(():void => {
            mockTransaction = {} as Transaction;

            jest.clearAllMocks();
        });

        it("should call createSelf with correct parameters", async ():Promise<void> => {
            jest.spyOn(CompanyServiceImpl.getInstance(), "createSelf").mockResolvedValue(undefined);

            const companyData = {
                name: "Test Company",
                industry: "Tech"
            } as any;

            const customerId = "12345";
            const stripeAccount = "acct_67890";

            await service["createAssociationsSelf"](companyData, customerId, stripeAccount, mockTransaction);

            expect(CompanyServiceImpl.getInstance().createSelf).toHaveBeenCalledWith(
                {
                    ...companyData,
                    customer_id: customerId,
                    stripe_account: stripeAccount
                },
                { transaction: mockTransaction }
            );
        });

        it("should throw ServerError if createSelf fails", async ():Promise<void> => {
            jest.spyOn(CompanyServiceImpl.getInstance(), "createSelf").mockRejectedValue(new Error("DB error"));

            const companyData = {
                name: "Test Company",
                industry: "Tech"
            } as any;

            const customerId = "12345";
            const stripeAccount = "acct_67890";

            await expect(service["createAssociationsSelf"](companyData, customerId, stripeAccount, mockTransaction))
                .rejects.toThrow(ServerError);

            await expect(service["createAssociationsSelf"](companyData, customerId, stripeAccount, mockTransaction))
                .rejects.toThrow("Failed to create company: DB error");
        });
    });

    describe('update', (): void =>
    {
        it('should throw ServerError if customer is not found', async (): Promise<void> =>
        {
            const body = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John Doe'
            };

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            (Customer.findByPk as jest.Mock).mockResolvedValue(null);

            await expect(service.update(body)).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, `Customer with ID ${body.id} not found.`));
        });

        it('should throw ServerError if update fails after finding user', async (): Promise<void> =>
        {
            const body = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John Doe'
            };

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            const mockUser = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                image: 'old-image.jpg',
                update: jest.fn().mockRejectedValue(new Error('DB error')),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name
                })
            };
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, 'DB error')
            );
        });

        it('should throw ServerError if password generation fails', async (): Promise<void> => {
            const body = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John Doe',
                password: 'newpassword123'
            };

            const errorMessage = 'Password hashing failed';

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findByPk as jest.Mock).mockResolvedValue({
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                image: 'old-image.jpg',
                update: jest.fn().mockResolvedValue([1]),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name
                })
            });

            const generatePasswordSpy = jest.spyOn(PasswordUtils, 'generatePassword').mockRejectedValue(new Error(errorMessage));

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to create password with error: ${errorMessage}`)
            );

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);
        });

        it('should update password correctly when password is provided', async (): Promise<void> => {
            const body = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John Doe',
                password: 'newpassword123'
            };

            const hashedPassword = 'hashedpassword123';

            const mockUser = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                image: 'old-image.jpg',
                update: jest.fn().mockResolvedValue([1]),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name
                })
            };

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);
            jest.spyOn(service, 'validateOutput').mockReturnValue({
                customer_id: body.id,
                password: hashedPassword,
                first_name:"test",
                last_name:"test",
                email:"test@test.com",
                created_at:Date.now(),
                updated_at:Date.now(),
                stripe_account:"reviro",
                image: 'new-image.jpg',
                gender:"male",
                landline_number:"test",
                phone_number:"test",
                source_of_client:"reviro",
                business_goals:["test"],
                lead_id:"test",
                responsible_sales_agent:"asdasd"
            });


            const generatePasswordSpy = jest.spyOn(PasswordUtils, 'generatePassword').mockResolvedValue({
                password: body.password,
                hashedPassword: hashedPassword
            });

            jest.spyOn(ImageUtils, 'updateImage').mockResolvedValue('new-image.jpg');

            const updatedUser:ICustomer = await service.update(body);

            expect(generatePasswordSpy).toHaveBeenCalledWith(body.password);

            expect(updatedUser.password).toBe(hashedPassword);

            expect(mockUser.update).toHaveBeenCalled();
        });

        it('should throw ServerError if an error occurs while fetching customer', async (): Promise<void> => {
            const body = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John Doe'
            };

            (CustomerDataValidator.validateUpdateRequestBody as jest.Mock).mockReturnValue({ value: body });

            const error = new Error('Database connection error');
            (Customer.findByPk as jest.Mock).mockRejectedValue(error);

            await expect(service.update(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to update customer with error:  ${error.message}`)
            );
        });

        it('should successfully update the customer and return updated data', async (): Promise<void> =>
        {
            const body = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                name: 'John Doe',
                image: 'new-image.jpg'
            };
            const mockUser = {
                id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd',
                image: 'old-image.jpg',
                update: jest.fn().mockResolvedValue([1]),
                toJSON: jest.fn().mockReturnValue({
                    id: body.id,
                    name: body.name,
                    image: 'new-image.jpg'
                })
            };

            jest.spyOn(service, 'validateOutput').mockReturnValue(createdCustomer);

            (Customer.findByPk as jest.Mock).mockResolvedValue(mockUser);

            (ImageUtils.updateImage as jest.Mock).mockResolvedValue('news-image.jpg');

            await service.update(body);

            expect(mockUser.update).toHaveBeenCalledWith({
                name: body.name,
                image: 'news-image.jpg'
            });
            expect(mockUser.toJSON).toHaveBeenCalled();
            expect(ImageUtils.updateImage).toHaveBeenCalledWith(mockUser.image, body.image);
        });
    });

    describe('fetchByID', (): void =>
    {
        it('should return the customer on successful fetch', async (): Promise<void> =>
        {
            const body = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };
            (CustomerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            (Customer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCustomer)
            });

            const result: ICustomer = await service.fetchById(body);

            const validateOutputMock = jest.spyOn(service, 'validateOutput').mockReturnValue(createdCustomer);

            expect(result).toEqual(createdCustomer);
            expect(Customer.findByPk).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it('should throw ServerError if fetching customer by ID fails', async (): Promise<void> => {
            const body = { id: '380efe7c-5fb3-4b62-a955-7d3f96b983cd' };

            (CustomerDataValidator.validateFetchByIdRequestBody as jest.Mock).mockReturnValue({
                value: body
            });

            const error = new Error('Database error');
            (Customer.findByPk as jest.Mock).mockRejectedValue(error);

            await expect(service.fetchById(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, `Failed to get customer by id: ${error.message}`)
            );
        });
    });

    describe('fetchAll', (): void =>
    {
        it('should return paginated customer data on successful fetch', async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = {};
            const mockCustomers = {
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

            const validateOutputMock = jest.spyOn(service, 'validateOutput').mockReturnValue(createdCustomer);

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue(mockCustomers);

            await service.fetchAll(params, options);

            expect(PaginationUtils.paginate).toHaveBeenCalled();
            expect(validateOutputMock).toHaveBeenCalled();
        });

        it('should return empty result if no customers match the filters', async (): Promise<void> =>
        {
            const params = { page: 1, size: 10 };
            const options = { where: { first_name: 'Nonexistent' } };

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: { first_name: 'Nonexistent' } }
            });

            (PaginationUtils.paginate as jest.Mock).mockResolvedValue({
                rows: [],
                count: 0,
                page: 1,
                totalPages: 0
            });

            const validateOutputMock = jest.spyOn(service, 'validateOutput').mockReturnValue({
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
                expect.objectContaining({ where: { first_name: 'Nonexistent' } })
            );
        });

        it('should throw ServerError if fetching customers fails', async (): Promise<void> => {
            const params = { page: 1, size: 10 };
            const options = {};

            (PaginationUtils.prepareFetchOptions as jest.Mock).mockReturnValue({
                paginationParams: { page: 1, size: 10 },
                filters: { where: {} }
            });

            (PaginationUtils.paginate as jest.Mock).mockRejectedValue(new Error('Database error'));

            await expect(service.fetchAll(params, options)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, 'Failed to get all customers with error:  Database error')
            );
        });
    });

    describe("createAssociations", ():void => {

        it('should throw ServerError if creating locations fails', async (): Promise<void> => {
            const companyData: ICompanyOnboarding = {
                name: 'Test Company',
                image: 'image-url',
                website: 'https://test.com',
                nature_of_business: 'Tech',
                size: "medium",
                billing: {
                    customer_id: 'customer-id',
                    billing_id: '',
                    company_id: '',
                    street: '',
                    city: '',
                    country: '',
                    postcode: ''
                },
                locations: [{
                    image: "test",
                    google_id: "test",
                    place_id: "test",
                    address: "test",
                    name: "test",
                    slug: "test",
                    heroboard_name: "test",
                    same_as_billing: true,
                    is_heroboard_active: true,
                    is_initial_fetch: true,
                    shipping: {}
                }],
                subscription: {
                    duration: 0,
                    trial_duration: 0,
                    start_date: 0,
                    licence_fee: 0,
                    price_id: '',
                    currency: '',
                    social_contribution_fee: '',
                    licence_billing_cycle: ''
                }
            };
            const customerId = 'customer-id';
            const stripeAccount = 'source';
            const transaction: Transaction = {} as Transaction;

            const bulkCreateMock = jest.spyOn(service as any, 'bulkCreateLocationsWithAssociations');
            bulkCreateMock.mockRejectedValue(new Error('Bulk create error'));

            await expect(service["createAssociations"](companyData, customerId, stripeAccount, transaction))
                .rejects.toThrow(
                    new ServerError(ServerError.INTERNAL, 'Failed to create locations with error: Cannot read properties of undefined (reading \'company_id\')')
                );
        });

        it('should throw ServerError if creating the company fails', async (): Promise<void> => {
            const companyData: ICompanyOnboarding = {
                name: 'Test Company',
                image: 'image-url',
                website: 'https://test.com',
                nature_of_business: 'Tech',
                size:"medium",
                billing: {
                    customer_id: 'customer-id',
                    billing_id: '',
                    company_id: '',
                    street: '',
                    city: '',
                    country: '',
                    postcode: ''
                },
                locations:[{
                    image: "test",
                    google_id: "test",
                    place_id: "test",
                    address: "test",
                    name: "test",
                    slug: "test",
                    heroboard_name: "test",
                    same_as_billing: true,
                    is_heroboard_active: true,
                    is_initial_fetch: true,
                    shipping: {}
                }],
                subscription: {
                    duration: 0,
                    trial_duration: 0,
                    start_date: 0,
                    licence_fee: 0,
                    price_id: '',
                    currency: '',
                    social_contribution_fee: '',
                    licence_billing_cycle: ''
                }
            };
            const customerId = 'customer-id';
            const sourceOfClient = 'source';
            const transaction: Transaction = {} as Transaction;

            const createMock = CompanyServiceImpl.getInstance().create as jest.Mock;
            createMock.mockRejectedValue(new Error('Database error'));

            await expect((service as any).createAssociations(companyData, customerId, sourceOfClient, transaction))
                .rejects
                .toThrow(new ServerError(ServerError.INTERNAL, 'Failed to create company: Database error'));
        });
    })

    describe('fetchByEmail', (): void =>
    {
        it('should throw ValidationError if validation fails', async (): Promise<void> =>
        {
            const body = { email: 'invalid-email' };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({
                error: { message: 'Validation failed' }
            } as ValidationResult);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ValidationError);
        });

        it('should throw ServerError if fetching by email fails', async (): Promise<void> =>
        {
            const body = { email: 'john.doe@example.com' };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findOne as jest.Mock).mockRejectedValue(new Error('DB error'));

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });

        it('should return the customer on successful fetch', async (): Promise<void> =>
        {
            const body = { email: 'john.doe@example.com' };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });

            (Customer.findOne as jest.Mock).mockResolvedValue({
                toJSON: jest.fn().mockReturnValue(createdCustomer)
            });

            await service.fetchByEmail(body);

            expect(Customer.findOne).toHaveBeenCalled();
        });

        it('should return null if customer is not found and shouldThrow is false', async (): Promise<void> => {
            const body = { email: 'john.doe@example.com' };

            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });

            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            const result = await service.fetchByEmail(body, false);

            expect(result).toBeNull();
            expect(Customer.findOne).toHaveBeenCalledWith({ where: { email: body.email } });
        });

        describe('fetchByGoogleId', (): void =>
        {
            it('should throw ValidationError if validation fails', async (): Promise<void> =>
            {
                const body = { google_id: 'invalid-google-id' };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({
                    error: { message: 'Validation failed' }
                } as ValidationResult);

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ValidationError);
            });

            it('should throw ServerError if fetching by Google ID fails', async (): Promise<void> =>
            {
                const body = { google_id: 'google-id-123' };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });
                (Customer.findOne as jest.Mock).mockRejectedValue(new Error('DB error'));

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
            });

            it('should return the customer on successful fetch', async (): Promise<void> =>
            {
                const body = { google_id: 'google-id-123' };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });

                (Customer.findOne as jest.Mock).mockResolvedValue({
                    toJSON: jest.fn().mockReturnValue(createdCustomer)
                });

                await service.fetchByGoogleId(body);

                expect(Customer.findOne).toHaveBeenCalled();
            });

            it('should return null if customer is not found and shouldThrow is false', async (): Promise<void> => {
                const body = { google_id: 'some-google-id' };

                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });

                (Customer.findOne as jest.Mock).mockResolvedValue(null);

                const result: ICustomer = await service.fetchByGoogleId(body, false);

                expect(result).toBeNull();

                expect(Customer.findOne).toHaveBeenCalledWith({ where: { google_id: body.google_id } });
            });

            it('should throw ServerError if no customer is found', async (): Promise<void> =>
            {
                const body = { google_id: 'nonexistent-google-id' };
                (CustomerDataValidator.validateFetchCustomerByGoogleIdRequestBody as jest.Mock).mockReturnValue({ value: body });
                (Customer.findOne as jest.Mock).mockResolvedValue(null);

                await expect(service.fetchByGoogleId(body)).rejects.toThrow(ServerError);
            });
        });

        it('should throw ServerError if no customer is found', async (): Promise<void> =>
        {
            const body = { email: 'nonexistent@example.com' };
            (CustomerDataValidator.validateGetCustomerByEmailRequestBody as jest.Mock).mockReturnValue({ value: body });
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(service.fetchByEmail(body)).rejects.toThrow(ServerError);
        });
    });

    describe('selfOnboard', ():void => {

        it('should rollback the transaction if an error occurs during customer creation', async ():Promise<void> => {
            const customerOnboarding: ICustomerOnboarding = {
                customer: {
                    customer_id:"asda",
                    email: 'test@example.com',
                    first_name: 'John',
                    last_name: 'Doe',
                    phone_number: '+1234567890',
                    image: '',
                    gender: 'Male',
                    landline_number: '9876543210',
                    source_of_client: 'Referral',
                    stripe_account: 'stripe_abc123',
                    responsible_sales_agent: 'Agent Smith',
                    business_goals: ['Increase Revenue'],
                    lead_id: 'lead_123',
                },
                companies: []
            };

            const mockTransaction = {
                rollback: jest.fn(),
                commit: jest.fn(),
            };

            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            CustomerServiceImpl.prototype.create = jest.fn().mockRejectedValue(new Error('DB error'));

            await expect(service.selfOnboard(customerOnboarding)).rejects.toThrow(ServerError);
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it('should commit the transaction on success', async ():Promise<void> => {
            const customerOnboarding: ICustomerOnboarding = {
                customer: {
                    customer_id:"asdasd",
                    email: 'test1@example.com',
                    first_name: 'John',
                    last_name: 'Doe',
                    phone_number: '+1234567890',
                    image: '',
                    gender: 'Male',
                    landline_number: '9876543210',
                    source_of_client: 'Referral',
                    stripe_account: 'stripe_abc123',
                    responsible_sales_agent: 'Agent Smith',
                    business_goals: ['Increase Revenue'],
                    lead_id: 'lead_123',
                },
                companies: []
            };

            const mockCreatedCustomer = {
                customer_id: 'customer123',
                ...customerOnboarding.customer,
                created_at: Date.now(),
                updated_at: Date.now()
            };

            const mockTransaction = {
                rollback: jest.fn(),
                commit: jest.fn(),
            };

            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            CustomerServiceImpl.prototype.create = jest.fn().mockResolvedValue(mockCreatedCustomer);
            CustomerServiceImpl.prototype["createAssociationsSelf"] = jest.fn().mockResolvedValue(undefined);
            CustomerServiceImpl.prototype["publishCustomerOnboardedEvent"] = jest.fn().mockResolvedValue(undefined);

            jest.spyOn(SocketManager.getInstance(), 'broadcast').mockImplementation(():void => {});

            await service.selfOnboard(customerOnboarding);

            expect(mockTransaction.commit).toHaveBeenCalled();
            expect(SocketManager.getInstance().broadcast).toHaveBeenCalled();
        });

        it('should rollback the transaction if an error occurs during associations or event publishing', async ():Promise<void> => {
            const customerOnboarding: ICustomerOnboarding = {
                customer: {
                    customer_id:"asda",
                    email: 'test@example.com',
                    first_name: 'John',
                    last_name: 'Doe',
                    phone_number: '+1234567890',
                    image: '',
                    gender: 'Male',
                    landline_number: '9876543210',
                    source_of_client: 'Referral',
                    stripe_account: 'stripe_abc123',
                    responsible_sales_agent: 'Agent Smith',
                    business_goals: ['Increase Revenue'],
                    lead_id: 'lead_123',
                },
                companies: [
                    {
                        company_id: 'company123',
                        name: 'Test Company',
                        image:"asdas",
                        website:"asdas",
                        nature_of_business:"reviro",
                        size:"big",
                    }
                ]
            } as any;

            const mockCreatedCustomer = {
                customer_id: 'customer123',
                ...customerOnboarding.customer,
                created_at: Date.now(),
                updated_at: Date.now()
            };

            const mockTransaction = {
                rollback: jest.fn(),
                commit: jest.fn(),
            };

            PostgresManager.getInstance = jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            });

            CustomerServiceImpl.prototype.create = jest.fn().mockResolvedValue(mockCreatedCustomer);
            CustomerServiceImpl.prototype["createAssociationsSelf"] = jest.fn().mockRejectedValue(new Error('Associations error'));

            await expect(service.selfOnboard(customerOnboarding)).rejects.toThrow('Associations error');
            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe('onboard', (): void =>
    {
        const customer = {
            customer_id: 'some-id',
            email: 'customer@example.com',
            first_name: 'John',
            last_name: 'Doe',
            gender: 'Male',
            stripe_account:"reviro",
            landline_number: '123-456-7890',
            source_of_client: 'Referral',
            responsible_sales_agent: 'Agent Name',
            business_goals: ['Increase sales'],
            lead_id: 'lead-id'
        };

        it('should throw ServerError if validation fails', async (): Promise<void> =>
        {
            const body = {
                customer: {
                    ...customer
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({
                error: { message: 'Validation failed' }
            } as ValidationResult);

            await expect(service.onboard(body)).rejects.toThrow(ServerError);
        });

        it('should throw ServerError if onboarding fails', async (): Promise<void> =>
        {
            const body = {
                customer: {
                    ...customer
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({ value: body });
            jest.spyOn(service, 'create').mockRejectedValue(new Error('Create failed'));

            await expect(service.onboard(body)).rejects.toThrow(ServerError);
        });

        it('should throw ServerError if customer creation fails and transaction rollback is triggered', async (): Promise<void> => {
            const body = {
                customer: {
                    ...customer
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({ value: body });

            jest.spyOn(service, 'create').mockRejectedValue(new Error('Customer creation failed'));

            const mockTransaction = {
                rollback: jest.fn()
            };
            jest.spyOn(PostgresManager, 'getInstance').mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);

            await expect(service.onboard(body)).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, 'Failed to onboard customer: Customer creation failed')
            );

            expect(mockTransaction.rollback).toHaveBeenCalled();
        });

        it('should publish an event after successful onboarding', async (): Promise<void> =>
        {
            const body = {
                customer: {
                    ...customer
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({ value: body });

            jest.spyOn(service, 'create').mockResolvedValue(createdCustomer);

            (RabbitManager.getInstance as jest.Mock).mockReturnValue({
                publish: jest.fn()
            });

            jest.spyOn(PostgresManager, 'getInstance').mockReturnValue({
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

        it('should throw ServerError if company creation fails and transaction rollback is triggered', async (): Promise<void> => {
            const body = {
                customer: {
                    ...customer
                },
                companies: []
            };

            (CustomerDataValidator.validateOnboardCustomerRequestBody as jest.Mock).mockReturnValue({ value: body });

            jest.spyOn(service, 'create').mockResolvedValue(createdCustomer);

            jest.spyOn(service as any, 'createAssociations').mockRejectedValue(new Error('Failed to create company'));

            jest.spyOn(service as any, 'publishEvents').mockRejectedValue(new Error('Failed to create company'));
            const mockTransaction = {
                rollback: jest.fn()
            };

            jest.spyOn(PostgresManager, 'getInstance').mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue(mockTransaction)
                }
            } as unknown as ReturnType<typeof PostgresManager.getInstance>);


            await expect(service.onboard(body)).rejects.toThrow(new Error('Failed to create company'));

            expect(logger.error).toHaveBeenCalledWith('Failed to create company or its associations: Failed to create company');

            expect(mockTransaction.rollback).toHaveBeenCalled();
        });
    });

    describe("resendOnboardingEmail", ():void => {

        it("should successfully resend the onboarding email", async ():Promise<void> => {
            jest.spyOn(service, "fetchById").mockResolvedValue(createdCustomer);

            (JWT.generateJWT as jest.Mock).mockReturnValue("mock_access_token");

             jest.spyOn(RabbitManager.getInstance(), "publish").mockResolvedValue(undefined);

            const result:ICustomer = await service.resendOnboardingEmail({ id: "123" });

            expect(service.fetchById).toHaveBeenCalledWith({ id: "123" }, {});
            expect(JWT.generateJWT).toHaveBeenCalledWith(
                { login_type: "CUSTOMER_LOGIN" },
                { subject: "380efe7c-5fb3-4b62-a955-7d3f96b983cd", expiresIn: Constants.DEFAULT_JWT_EXPIRATION }
            );
            expect(result).toEqual(createdCustomer);
        });

        it("should throw ServerError when fetchById fails", async ():Promise<void> => {
            jest.spyOn(service, "fetchById").mockRejectedValue(new Error("Database error"));

            await expect(service.resendOnboardingEmail({ id: "123" })).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Database error")
            );

            expect(service.fetchById).toHaveBeenCalledWith({ id: "123" }, {});
        });
    });

    describe("fetchCurrentStateByEmail", ():void => {

        it("should return customer state when email exists", async ():Promise<void> => {
            const mockCustomer = {
                customer_id: "123",
                onboarding_status: "pending",
                toJSON: jest.fn().mockReturnValue({ customer_id: "123", onboarding_status: "pending" }),
            };

            (Customer.findOne as jest.Mock).mockResolvedValue(mockCustomer);
            jest.spyOn(service, "validateOutput").mockReturnValue(mockCustomer.toJSON());

            const result:Partial<ICustomer> = await service.fetchCurrentStateByEmail({ email: "test@example.com" });

            expect(Customer.findOne).toHaveBeenCalledWith({
                where: { email: "test@example.com" },
                attributes: ["customer_id", "onboarding_status"],
            });
            expect(service.validateOutput).toHaveBeenCalledWith(mockCustomer.toJSON(), ValidationTypes.SINGLE_ATTRIBUTES);
            expect(result).toEqual({ customer_id: "123", onboarding_status: "pending" });
        });

        it("should return null when customer does not exist and shouldThrow is false", async ():Promise<void>  => {
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            const result:Partial<ICustomer>  = await service.fetchCurrentStateByEmail({ email: "test@example.com" });

            expect(Customer.findOne).toHaveBeenCalledWith({
                where: { email: "test@example.com" },
                attributes: ["customer_id", "onboarding_status"],
            });
            expect(result).toBeNull();
        });

        it("should throw ServerError when customer does not exist and shouldThrow is true", async ():Promise<void>  => {
            (Customer.findOne as jest.Mock).mockResolvedValue(null);

            await expect(
                service.fetchCurrentStateByEmail({ email: "test@example.com" }, true)
            ).rejects.toThrow(new ServerError(ServerError.NOT_FOUND, "State: Customer with email: test@example.com does not exist"));
        });

        it("should throw ServerError when database query fails", async ():Promise<void>  => {
            (Customer.findOne as jest.Mock).mockRejectedValue(new Error("DB query failed"));

            await expect(service.fetchCurrentStateByEmail({ email: "test@example.com" })).rejects.toThrow(
                new ServerError(ServerError.INTERNAL, "Failed to get customer current state by email: test@example.com: DB query failed")
            );
        });
    });

    describe('checkEmailExists', (): void => {
        it('should throw a ServerError when Customer.findOne throws an error', async ():Promise<void> => {
            const email = 'test@example.com';
            const mockError = new Error('Database connection error');

            (Customer.findOne as jest.Mock).mockRejectedValue(mockError);

            await expect(service['checkEmailExists'](email))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, `Failed to find customer with email ${email}, error: ${mockError.message}`));
        });

        it('should throw a ServerError when a customer with the given email already exists', async ():Promise<void> => {
            const email = 'existing@example.com';
            const mockCustomer = { id: 1, email };

            (Customer.findOne as jest.Mock).mockResolvedValue(mockCustomer);

            await expect(service['checkEmailExists'](email))
                .rejects.toThrow(new ServerError(ServerError.INTERNAL, `Customer with email ${email} already exist`));
        });
    });
});

function Enforce(): void
{
}