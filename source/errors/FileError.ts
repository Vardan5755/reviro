import { createLogger } from "@utils/logger/Log";
import { constants as HttpStatuses } from "http2";
import pino from "pino";
import { CustomError } from "./CustomError";

const logger: pino.Logger = createLogger(module);

/**
 * Class representing a Template error.
 * Extends the CustomError class.
 */
export class FileError extends CustomError
{
    /**
     * Error code for file upload failed.
     */
    public static FILE_UPLOAD_FAILED: string = "File_UPLOAD_FAILED";

    /**
     * Error code for unsupported file format.
     */
    public static UNSUPPORTED_FILE_FORMAT: string = "UNSUPPORTED_FILE_FORMAT";

    /**
     * Error code for failed resolve path.
     */
    public static FAILED_RESOLVE_PATH: string = "FAILED_RESOLVE_PATH";

    /**
     * Error code for PDF generation failed.
     */
    public static PDF_GENERATION_FAILED: string = "PDF_GENERATION_FAILED";

    /**
     * Error code for image generation failed.
     */
    public static IMAGE_GENERATION_FAILED: string = "IMAGE_GENERATION_FAILED";

    /**
     * Error code for template generation failed.
     */
    public static GENERATION_FAILED: string = "GENERATION_FAILED";

    /**
     * Constructs a new instance of the TemplateError class.
     * @param code - The error code.
     * @param message - The error message.
     * @param fields - Optional array of fields related to the error.
     * @param data - Optional additional data associated with the error.
     * @param info - Optional additional information associated with the error.
     */
    constructor(code: string, message: string, fields?: string[], info?: Record<string, any>, data?: Record<string, any>)
    {
        super("TemplateError");
        this.code = code;
        this.message = message;
        this.status = this.getStatus();
        this.fields = fields;
        this.info = info;
        this.data = data;
    }

    /**
     * Gets the HTTP status code based on the error code.
     * @returns The HTTP status code.
     */
    private getStatus(): number
    {
        const statusMap: Record<string, number> = {
            [FileError.FILE_UPLOAD_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [FileError.UNSUPPORTED_FILE_FORMAT]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [FileError.FAILED_RESOLVE_PATH]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [FileError.PDF_GENERATION_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR,
            [FileError.IMAGE_GENERATION_FAILED]: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR
        };

        const status: number = statusMap[this.code];

        if (!status)
        {
            logger.warn(`Unknown error status code ${this.code}`);

            return HttpStatuses.HTTP_STATUS_BAD_REQUEST;
        }

        return status;
    }
}
