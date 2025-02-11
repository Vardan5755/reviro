import { IDeleteBody } from "@common/io/ICustomService";
import { InstantiationError } from "@errors/InstantiationError";
import {
    CustomerController
} from "@modules/user-service/controllers/customer/CustomerController";
import {
    CustomerService
} from "@modules/user-service/services/customer/CustomerService";
import {
    CustomerServiceImpl
} from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import { IAdversusResponse } from "@modules/user-service/services/io/IAdversus";
import {
    ICustomer,
    ICustomerOnboarding
} from "@modules/user-service/services/io/ICustomer";
import { CustomRequest } from "@utils/http/CustomRequest";
import { ImageUtils } from "@utils/image/ImageUtils";
import { createLogger } from "@utils/logger/Log";
import { IPaginatedResult } from "@utils/pagination/app/io/IPagination";
import { ServiceResponse } from "@utils/response/ServiceResponse";
import { NextFunction, Request, Response } from "express";
import { constants as HttpStatuses } from "node:http2";
import pino from "pino";

const logger: pino.Logger = createLogger(module);

/**
 * Controller class for handling customer-related operations.
 * This class provides methods to create, delete, retrieve, and assign customers.
 */
export class CustomerControllerImpl implements CustomerController
{
    /**
     * Singleton instance of CustomerController.
     *
     * @private
     */
    private static instance: CustomerController;

    /**
     * The CustomerService instance to use for customer operations.
     * @private
     */
    private readonly service: CustomerService;

    /**
     * Constructs a new CustomerController instance.
     *
     * @param service - The CustomerService instance to use for customer operations.
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(service: CustomerService, enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use CustomerController.getInstance() instead of new.");
        }

        this.service = service;
    }

    /**
     * Returns the singleton instance of CustomerController.
     *
     * @returns The singleton instance of CustomerController.
     */
    public static getInstance(): CustomerController
    {
        if (!CustomerControllerImpl.instance)
        {
            CustomerControllerImpl.instance = new CustomerControllerImpl(CustomerServiceImpl.getInstance(), Enforce);
        }

        return CustomerControllerImpl.instance;
    }

    /**
     * Handles the creation of a new customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public createHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            if (req.body.image)
            {
                req.body.image = await ImageUtils.saveBase64Image(req.body.image);
            }

            customer = await this.service.create(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to create customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the customer onboarding.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public onboardHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            const onboardingData: ICustomerOnboarding = req.body;

            if (onboardingData.customer?.image)
            {
                onboardingData.customer.image = await ImageUtils.saveBase64Image(onboardingData.customer.image);
            }

            await ImageUtils.saveEntityImages(onboardingData.companies);

            customer = await this.service.onboard(onboardingData);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles the customer self-onboarding.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public selfOnboardHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: Partial<ICustomer>;

        try
        {
            const onboardingData: ICustomerOnboarding = req.body;

            if (onboardingData.customer?.image)
            {
                onboardingData.customer.image = await ImageUtils.saveBase64Image(onboardingData.customer.image);
            }

            await ImageUtils.saveEntityImages(onboardingData.companies);

            customer = await this.service.selfOnboard(onboardingData);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer, false, HttpStatuses.HTTP_STATUS_CREATED);
    };

    /**
     * Handles resending the onboarding email to a customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public resendOnboardingEmailHandler: (req: CustomRequest, res: Response, next: NextFunction) => Promise<void> = async (req: CustomRequest, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.resendOnboardingEmail(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles the deletion of a customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public deleteHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let deleteBody: IDeleteBody;

        try
        {
            deleteBody = await this.service.delete(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, deleteBody);
    };

    /**
     * Handles updating a customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public updateHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.update({ ...req.body, ...req.params });
        }
        catch (error)
        {
            logger.error(`Failed to update customer with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles retrieving a customer by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: ICustomer;

        try
        {
            customer = await this.service.fetchById(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles retrieving a customer by its ID.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchCurrentStateByIdHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customer: Partial<ICustomer>;

        try
        {
            customer = await this.service.fetchCurrentStateByEmail(req.params);
        }
        catch (error)
        {
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customer);
    };

    /**
     * Handles retrieving all customers.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public fetchAllHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let customers: IPaginatedResult<ICustomer>;

        try
        {
            customers = <IPaginatedResult<ICustomer>> await this.service.fetchAll(req.query);
        }
        catch (error)
        {
            logger.error(`Failed to get customers with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, customers, true);
    };

    /**
     * Handles building the self-onboarding URL for a customer.
     *
     * @param req - The request object.
     * @param res - The response object.
     * @param next - The next middleware function.
     */
    public buildSelfOnboardingURLHandler: (req: Request, res: Response, next: NextFunction) => Promise<void> = async (req: Request, res: Response, next: NextFunction): Promise<void> =>
    {
        let adversusResponse: IAdversusResponse;

        try
        {
            adversusResponse = await this.service.buildSelfOnboardingURL(req.body);
        }
        catch (error)
        {
            logger.error(`Failed to build adversus response with error: ${error.message}`);
            next(error);

            return;
        }

        this.handleSuccessResponse(res, adversusResponse);
    };

    /**
     * Handles the service response.
     *
     * @param res - The response object.
     * @param outcome - The outcome of the service operation.
     * @param pagination -Whether to paginate the response.
     * @param status - The HTTP status code to set.
     */
    public handleSuccessResponse(res: Response, outcome: {}, pagination: boolean = false, status: number = HttpStatuses.HTTP_STATUS_OK): void
    {
        const serviceResponse: ServiceResponse = new ServiceResponse(res)
            .setStatus(status);

        if (pagination)
        {
            const { data, pages } = outcome as IPaginatedResult<ICustomer>;
            serviceResponse.setOutcome(data, pages);
        }
        else
        {
            serviceResponse.setOutcome(outcome);
        }

        serviceResponse.send();
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}
