import { ValidationTypes } from "@common/io/enum/ResponseTypes";
import { IById, IDeleteBody } from "@common/io/ICustomService";
import { PartnerAccessControlServiceImpl } from "@common/partner/impl/PartnerAccessControlServiceImpl";
import { PartnerAccessControlService } from "@common/partner/PartnerAccessControlService";
import CustomerOrder from "@config/db/models/CustomerOrder";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import { ValidationError } from "@errors/ValidationError";
import { IServiceData } from "@modules/auth-service/authorization/authorize/io/IVerifiedRequest";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { PaginationUtils } from "@utils/pagination/app/PaginationUtils";
import { ValidationResult } from "joi";
import { FindOptions } from "sequelize";
import { CustomerOrderService } from "@modules/fulfillment-service/services/customer-order/CustomerOrderService";
import {
    CustomerOrderDataValidator
} from "@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator";
import { ICustomerOrder } from "@modules/fulfillment-service/services/customer-order/io/ICustomerOrder";
import Customer from "@config/db/models/Customer";
import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";

/**
 * Service class for managing customer-orders.
 */
export class CustomerOrderServiceImpl implements CustomerOrderService
{
    /**
     * Singleton instance of CustomerOrderService.
     */
    private static instance: CustomerOrderService;

    /**
     * The partner access control service instance.
     */
    private readonly partnerAccessControlService: PartnerAccessControlService;

    /**
     * Private constructor to enforce a Singleton pattern.
     *
     * @param enforce - Function to enforce a Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerOrderServiceImpl.getInstance() instead of new.");
        }

        this.partnerAccessControlService = PartnerAccessControlServiceImpl.getInstance();
    }

    /**
     * Gets the singleton instance of CustomerOrderService.
     *
     * @returns The singleton instance of CustomerOrderService.
     */
    public static getInstance(): CustomerOrderService
    {
        if (!CustomerOrderServiceImpl.instance)
        {
            CustomerOrderServiceImpl.instance = new CustomerOrderServiceImpl(Enforce);
        }

        return CustomerOrderServiceImpl.instance;
    }

    /**
     * Creates a new customer-order.
     *
     * @param body - The request body containing customer-order data.
     * @returns The created customer-order.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order creation fails.
     */
    public async create(body: Partial<ICustomerOrder>): Promise<ICustomerOrder>
    {
        let customerOrder: CustomerOrder;

        try
        {
            customerOrder = await CustomerOrder.create(body);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to create customerOrder with error:  ${JSON.stringify(error.errors) || error.message}`);
        }

        try
        {
            const createdCustomerOrder: CustomerOrder = await CustomerOrder.findByPk(customerOrder.customer_order_id, {
                include: [
                    {
                        model: Customer
                    },
                    {
                        model: Company
                    },
                    {
                        model: Location
                    }
                ]
            });

            console.log(createdCustomerOrder.toJSON());

            return <ICustomerOrder> this.validateOutput(createdCustomerOrder.toJSON<ICustomerOrder>());
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Create group: Failed to get group: ${error.message}`);
        }
    };

    /**
     * Delete a customer-order by ID.
     *
     * @param body - The request body containing customer-order ID.
     * @param service_data - The service data containing user information.
     * @returns An object containing the ID and delete count.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order deletion fails.
     */
    public async delete(body: Partial<IById>, service_data: IServiceData): Promise<IDeleteBody>
    {
        const { id } = body;
        let customerOrder: CustomerOrder;

        try
        {
            customerOrder = await CustomerOrder.findByPk(id, {
                include: [
                    {
                        model: Customer
                    },
                    {
                        model: Company
                    },
                    {
                        model: Location
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to delete customerOrder with error:  ${error.message}`);
        }

        if (!customerOrder)
        {
            throw new ServerError(ServerError.NOT_FOUND, `User with ID ${id} not found.`);
        }

        const plainCustomerOrder: ICustomerOrder = customerOrder.toJSON<ICustomerOrder>();
        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<ICustomerOrder>>(plainCustomerOrder, service_data.verified_user);

        return { id };
    };

    /**
     * Updates a customer-order.
     *
     * @param body - The request body containing customer-order data.
     * @param service_data - The service data containing user information.
     * @returns The updated customer-order.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order update fails.
     */
    public async update(body: Partial<ICustomerOrder>, service_data: IServiceData): Promise<ICustomerOrder>
    {
        const { id, ...updatedValues } = body;

        let customerOrderToUpdate: CustomerOrder;

        try
        {
            customerOrderToUpdate = await CustomerOrder.findByPk(id, {
                include: [
                    {
                        model: Customer
                    },
                    {
                        model: Company
                    },
                    {
                        model: Location
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update customerOrder with error:  ${error.message}`);
        }

        if (!customerOrderToUpdate)
        {
            throw new ServerError(ServerError.NOT_FOUND, `CustomerOrder with ID ${id} not found.`);
        }

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<CustomerOrder>>(customerOrderToUpdate, service_data.verified_user);

        try
        {
            await customerOrderToUpdate.update(updatedValues);
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to update customerOrder: ${error.message}`);
        }

        return <ICustomerOrder> this.validateOutput(customerOrderToUpdate.toJSON<ICustomerOrder>());
    }

    /**
     * Gets an customer-order by ID.
     *
     * @param body - The request body containing customer-order ID.
     * @param options - The options to use when finding the customer-order.
     * @param service_data - The service data containing user information.
     * @returns The customer-order with the specified ID.
     * @throws ValidationError if validation fails.
     * @throws ServerError if customer-order retrieval fails.
     */
    public async fetchById(body: Partial<IById>, options: FindOptions = {}, service_data: IServiceData): Promise<ICustomerOrder>
    {
        const { id } = body;
        let customerOrder: CustomerOrder;

        try
        {
            customerOrder = await CustomerOrder.findByPk(id, {
                ...options,
                include: [
                    {
                        model: Customer
                    },
                    {
                        model: Company
                    },
                    {
                        model: Location
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get customerOrder by id with error:  ${error.message}`);
        }

        if (!customerOrder)
        {
            throw new ServerError(ServerError.NOT_FOUND, `CustomerOrder with ID ${id} not found.`);
        }

        const plainCustomerOrder: ICustomerOrder = customerOrder.toJSON<ICustomerOrder>();

        this.partnerAccessControlService.enforceMultiPartnerAccess<Partial<ICustomerOrder>>(plainCustomerOrder, service_data.verified_user);

        return <ICustomerOrder> this.validateOutput(plainCustomerOrder, (options && Object.keys(options).length) ? ValidationTypes.SINGLE_ATTRIBUTES : ValidationTypes.SINGLE);
    };

    /**
     * Fetches all customer-orders.
     *
     * @returns An array of all customer-orders.
     * @throws ServerError if customer-order retrieval fails.
     */
    public async fetchAll(params: {}, options: FindOptions = {}, service_data: IServiceData): Promise<IPaginatedResult<ICustomerOrder>>
    {
        const {
            paginationParams,
            filters
        } = PaginationUtils.prepareFetchOptions({
            params,
            defaultSortBy: "customer_order_id",
            searchFields: ["name"]
        });

        let customerOrders: IPaginatedResult<ICustomerOrder>;

        try
        {
            customerOrders = await PaginationUtils.paginate<CustomerOrder, ICustomerOrder>(CustomerOrder, paginationParams, {
                where: filters, ...options,
                include: [
                    {
                        model: Customer
                    },
                    {
                        model: Company
                    },
                    {
                        model: Location
                    }
                ]
            });
        }
        catch (error)
        {
            throw new ServerError(ServerError.INTERNAL, `Failed to get all customerOrders with error:  ${error.message}`);
        }

        customerOrders.data = this.partnerAccessControlService.filterByPartner<ICustomerOrder>(customerOrders.data, service_data.verified_user);

        return <IPaginatedResult<ICustomerOrder>> this.validateOutput(customerOrders, (options && Object.keys(options).length) ? ValidationTypes.ATTRIBUTES : ValidationTypes.ALL);
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     * @param customerOrder - The customer-order to validate.
     * @param type - The type of validation to perform.
     */
    public validateOutput(customerOrder: {} | {}[], type: ValidationTypes = ValidationTypes.SINGLE): ICustomerOrder | ICustomerOrder[] | IPaginatedResult<ICustomerOrder>
    {
        const validationMethods: Partial<Record<ValidationTypes, (data: {}) => ValidationResult>> = {
            [ValidationTypes.SINGLE]: CustomerOrderDataValidator.outputValidate,
            [ValidationTypes.ALL]: CustomerOrderDataValidator.outputArrayValidate,
            [ValidationTypes.ATTRIBUTES]: CustomerOrderDataValidator.outputAttributesValidate,
            [ValidationTypes.SINGLE_ATTRIBUTES]: CustomerOrderDataValidator.outputSingleAttributesValidate
        };

        const outputValidation: ValidationResult = validationMethods[type](customerOrder);

        if (outputValidation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, outputValidation.error.message);
        }

        return outputValidation.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
