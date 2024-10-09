import { ValidationError } from "../../../errors/ValidationError";
import { PaymentDataValidator } from "./validator/PaymentDataValidator";
import { ValidationResult } from "joi";

/**
 * Service class for managing payments.
 */
export class PaymentManagementService
{
    private static instance: PaymentManagementService;

    /**
     * Private constructor to enforce Singleton pattern.
     *
     * @param enforce - Function to enforce Singleton pattern.
     * @throws Error if instantiation is attempted directly.
     */
    private constructor(enforce: () => void)
    {
        if (enforce !== Enforce)
        {
            throw new Error("Error: Instantiation failed: Use PaymentManagementService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of PaymentManagementService.
     *
     * @returns The singleton instance of PaymentManagementService.
     */
    public static getInstance(): PaymentManagementService
    {
        if (!PaymentManagementService.instance)
        {
            PaymentManagementService.instance = new PaymentManagementService(Enforce);
        }

        return PaymentManagementService.instance;
    }

    /**
     * Creates a new payment.
     *
     * @param body - The request body containing payment data.
     * @returns The created payment.
     * @throws ValidationError if validation fails.
     * @throws ServerError if payment creation fails.
     */
    public async doWithdrawal(body: {}): Promise<{}>
    {
        // TODO: implement the doWithdrawal method

        return {};
    };

    /**
     * Processes the callback from the payment service.
     *
     * @param body - The request body containing callback data.
     * @returns The processed callback data.
     * @throws ValidationError if validation fails.
     */
    public async processCallback(body: {}): Promise<{}>
    {
        // TODO: implement the processCallback method

        return {};
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @param model - The model to validate.
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     */
    // FIXME: revisit this method after completing the doWithdrawal method
    // @ts-ignore
    private validateOutput(model: {}): {}
    {
        const validation: ValidationResult = PaymentDataValidator.outputValidate(model);

        if (validation.error)
        {
            throw new ValidationError(ValidationError.OUTPUT, validation.error.message);
        }

        return validation.value;
    };
}

/**
 * Function to enforce the Singleton pattern.
 */
function Enforce(): void
{
}