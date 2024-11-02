/**
 * Abstract class representing a custom error.
 * This class extends the built-in Error class and provides additional properties for error handling.
 */
export abstract class CustomError extends Error
{
    public status: number;
    public code: string;
    public name: string;
    public message: string;
    public data: {};

    /**
     * Constructs a new CustomError instance.
     *
     * @param name - The name of the error.
     * @param data - Optional additional data associated with the error.
     */
    protected constructor(name: string, data?: {})
    {
        super();

        if (data)
        {
            this.data = data;
        }

        this.name = name;
        Error.captureStackTrace(this, this.constructor);
    }
}
