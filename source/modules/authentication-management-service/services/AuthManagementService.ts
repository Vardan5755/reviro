import { ValidationError } from "../../../errors/ValidationError";
import { AuthDataValidator } from "./validator/AuthDataValidator";
import { ValidationResult } from "joi";

// TODO: leave this class empty for now, implement it later
/**
 * Service class for managing authentications.
 */
export class AuthManagementService
{
    private static instance: AuthManagementService;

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
            throw new Error("Error: Instantiation failed: Use AuthManagementService.getInstance() instead of new.");
        }
    }

    /**
     * Gets the singleton instance of AuthManagementService.
     *
     * @returns The singleton instance of AuthManagementService.
     */
    public static getInstance(): AuthManagementService
    {
        if (!AuthManagementService.instance)
        {
            AuthManagementService.instance = new AuthManagementService(Enforce);
        }

        return AuthManagementService.instance;
    }

    /**
     * Handles login requests with email and password.
     *
     * @param body - The request object.
     * @returns The response object.
     */
    public async loginHandler(body: {}): Promise<{}>
    {
        // TODO: implement the loginHandler method

        return {};
    };

    /**
     * Processes the callback from the authentication service.
     *
     * @param body - The request body containing callback data.
     * @returns The processed callback data.
     * @throws ValidationError if validation fails.
     */
    public async googleSSOCallback(body: {}): Promise<{}>
    {
        // TODO: implement the googleSSOCallback method

        return {};
    };

    /**
     * Validates the output model and returns the validated model or throws an error if validation fails.
     *
     * @param model - The model to validate.
     * @returns The validated model.
     * @throws ValidationError if output validation fails.
     */
    // FIXME: revisit this method after completing the service methods
    // @ts-ignore
    private validateOutput(model: {}): {}
    {
        const validation: ValidationResult = AuthDataValidator.outputValidate(model);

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
