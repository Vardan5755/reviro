import { TemplateError } from '@errors/TemplateError';
import { constants as HttpStatuses } from 'http2';
import { createLogger } from '@utils/logger/Log';
import pino from "pino";

jest.mock('@utils/logger/Log', () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
    }),
}));

const logger: pino.Logger = createLogger(module);

describe('TemplateError', () => {

    it('should instantiate with correct properties', () => {
        const errorCode:string = TemplateError.PDF_GENERATION_FAILED;
        const errorMessage = 'PDF generation failed';

        const error = new TemplateError(errorCode, errorMessage);

        expect(error.code).toBe(errorCode);
        expect(error.message).toBe(errorMessage);
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR);
    });

    it('should not log a warning for known error codes', () => {
        const errorCode:string = TemplateError.PDF_GENERATION_FAILED;
        new TemplateError(errorCode);

        expect(logger.warn).not.toHaveBeenCalled();
    });

    it('should return correct HTTP status for known error codes', () => {
        const errorCases:{code:string, expectedStatus:number}[] = [
            { code: TemplateError.PDF_GENERATION_FAILED, expectedStatus: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR },
            { code: TemplateError.IMAGE_GENERATION_FAILED, expectedStatus: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR },
            { code: TemplateError.UNSUPPORTED_TEMPLATE_FORMAT, expectedStatus: HttpStatuses.HTTP_STATUS_BAD_REQUEST },
            { code: TemplateError.TEMPLATE_GENERATION_FAILED, expectedStatus: HttpStatuses.HTTP_STATUS_INTERNAL_SERVER_ERROR },
        ];


        errorCases.forEach(({ code, expectedStatus }:{code:string, expectedStatus:number}) => {
            const error = new TemplateError(code);
            expect(error.status).toBe(expectedStatus);
        });
    });

    it('should fallback to HTTP_STATUS_BAD_REQUEST for unknown error codes', () => {
        const unknownErrorCode = 'UNKNOWN_ERROR';

        const error = new TemplateError(unknownErrorCode);

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(logger.warn).toHaveBeenCalledWith('Unknown error status code UNKNOWN_ERROR');
    });

    it('should handle missing message parameter in constructor', () => {
        const errorCode:string = TemplateError.IMAGE_GENERATION_FAILED;
        const error = new TemplateError(errorCode);

        expect(error.message).toBe('');
    });

    it('should log a warning when an unknown error code is encountered', () => {
        const unknownErrorCode = 'UNKNOWN_ERROR';
        new TemplateError(unknownErrorCode);

        expect(logger.warn).toHaveBeenCalled();
        expect(logger.warn).toHaveBeenCalledWith('Unknown error status code UNKNOWN_ERROR');
    });
});
