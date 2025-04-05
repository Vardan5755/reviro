import {BadRequestError} from '@errors/BadRequestError';
import {constants as HttpStatuses} from 'http2';
import {CustomError} from '@errors/CustomError';
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn()
    })
}));

const logger: pino.Logger = createLogger(module);

describe('BadRequestError', (): void => {

    afterEach((): void => {
        jest.restoreAllMocks();
    });

    it('should set the correct status and properties for NOT_ALLOWED', (): void => {
        const error = new BadRequestError(BadRequestError.NOT_ALLOWED, 'Not allowed message');

        expect(error).toBeInstanceOf(CustomError);
        expect(error.name).toBe('BadRequestError');
        expect(error.code).toBe(BadRequestError.NOT_ALLOWED);
        expect(error.message).toBe('Not allowed message');
        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it('should default to BAD_REQUEST and log a warning for unknown error code', (): void => {

        const error = new BadRequestError('UNKNOWN_CODE', 'Some message');

        const status: number = error['getStatus']();

        expect(status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
        expect(logger.warn).toHaveBeenCalledWith('Unknown error status code UNKNOWN_CODE');
    });


    it('should set the correct status and properties for BAD_ACTION', (): void => {
        const error = new BadRequestError(BadRequestError.BAD_ACTION, 'Bad action message');

        expect(error.status).toBe(HttpStatuses.HTTP_STATUS_BAD_REQUEST);
    });

    it('should expose static constants', (): void => {
        expect(BadRequestError.NOT_ALLOWED).toBe('NOT_ALLOWED');
        expect(BadRequestError.BAD_ACTION).toBe('BAD_ACTION');
    });
});
