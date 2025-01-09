import { createLogger } from '@utils/logger/Log';
import pino from 'pino';

jest.mock('pino', () =>
{
    return jest.fn().mockReturnValue({
        error: jest.fn()
    });
});

describe('Logger', (): void =>
{
    let mockLogger: jest.Mocked<pino.Logger>;

    beforeEach((): void =>
    {
        mockLogger = pino() as jest.Mocked<pino.Logger>;
    });

    it('should create a logger with a custom string name', (): void =>
    {
        const customLoggerName = 'customLogger';
        createLogger(customLoggerName);

        expect(pino).toHaveBeenCalledWith(expect.objectContaining({
            name: customLoggerName
        }));
    });

    it('should create a logger with a NodeModule object name', (): void =>
    {
        const mockNodeModule = { filename: '/path/to/image.ts' } as unknown as NodeModule;
        createLogger(mockNodeModule);

        expect(pino).toHaveBeenCalledWith(expect.objectContaining({
            name: 'to/file.ts'
        }));
    });

    it('should create a logger with a default name when no name is provided', (): void =>
    {
        createLogger();
        expect(pino).toHaveBeenCalledWith(expect.objectContaining({
            name: 'unhandled'
        }));
    });

    it('should call logger.error when an uncaught exception occurs', (): void =>
    {
        const error = new Error('Test uncaught exception');

        process.emit('uncaughtException', error);

        expect(mockLogger.error).toHaveBeenCalledWith(error, error.message);
    });

    it('should call logger.error when an uncaught exception occurs without a stack trace', (): void =>
    {
        const error = {} as Error;

        process.emit('uncaughtException', error);

        expect(mockLogger.error).toHaveBeenCalledWith('uncaughtException, no stack trace available');
    });

    it('should call logger.error when an unhandled rejection occurs', (): void =>
    {
        const error = new Error('Test unhandled rejection');

        process.emit('unhandledRejection' as any, error);

        expect(mockLogger.error).toHaveBeenCalledWith(error, error.message);
    });

    it('should call logger.error when an unhandled rejection occurs without a stack trace', (): void =>
    {
        const error = {} as Error;

        process.emit('unhandledRejection' as any, error);

        expect(mockLogger.error).toHaveBeenCalledWith('unhandledRejection, no stack trace available');
    });
});
