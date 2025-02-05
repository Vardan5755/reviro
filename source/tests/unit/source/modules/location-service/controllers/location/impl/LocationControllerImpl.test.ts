import { NextFunction, Request, Response } from 'express';
import {
    LocationControllerImpl
} from '@modules/location-service/controllers/location/impl/LocationControllerImpl';
import { InstantiationError } from '@errors/InstantiationError';
import {
    LocationServiceImpl
} from '@modules/location-service/services/location/impl/LocationServiceImpl';
import { ServiceResponse } from '@utils/response/ServiceResponse';
import {
    LocationController
} from '@modules/location-service/controllers/location/LocationController';
import { constants as HttpStatuses } from 'node:http2';
import { PostgresManager } from '@config/db/PostgresManager';
import {ImageUtils} from "@utils/image/ImageUtils";
import pino from "pino";
import {createLogger} from "@utils/logger/Log";

jest.mock('@modules/location-service/services/location/impl/LocationServiceImpl');
jest.mock('@config/db/PostgresManager');
jest.mock('@utils/image/ImageUtils');
jest.mock('@utils/response/ServiceResponse');
jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
    })
}));

const logger: pino.Logger = createLogger(module);

const mockService = {
    create: jest.fn(),
    delete: jest.fn(),
    update: jest.fn(),
    fetchById: jest.fn(),
    fetchAll: jest.fn(),
    createSelf: jest.fn(),
};

const mockReq = { body: {}, params: {}, query: {} } as unknown as Request;
const mockRes = {
    status: jest.fn().mockReturnThis(),
    json: jest.fn()
} as unknown as Response;
const mockNext = jest.fn() as unknown as NextFunction;

const mockServiceResponse = {
    setStatus: jest.fn().mockReturnThis(),
    setOutcome: jest.fn().mockReturnThis(),
    send: jest.fn()
};

(ServiceResponse as jest.Mock).mockImplementation(() => mockServiceResponse);

describe('LocationControllerImpl', (): void =>
{
    let controller: LocationControllerImpl;

    beforeEach((): void =>
    {
        jest.clearAllMocks();
        (LocationServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        controller = LocationControllerImpl.getInstance() as LocationControllerImpl;
    });

    describe('Singleton enforcement', (): void =>
    {
        it('should return the same instance', (): void =>
        {
            const instance1: LocationController = LocationControllerImpl.getInstance();
            const instance2: LocationController = LocationControllerImpl.getInstance();
            expect(instance1).toBe(instance2);
        });

        it('should throw an error if instantiated directly', (): void =>
        {
            expect((): any => new (LocationControllerImpl as any)(mockService, (): void =>
            {
            })).toThrow(InstantiationError);
        });
    });

    describe('createHandler', (): void =>
    {
        it('should call service.create and handle success', async (): Promise<void> =>
        {
            mockService.create.mockResolvedValue({ id: 1 });
            await controller.createHandler(mockReq, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it('should handle errors and call next', async (): Promise<void> =>
        {
            const error = new Error('Create Error');
            mockService.create.mockRejectedValue(error);
            await controller.createHandler(mockReq, mockRes, mockNext);

            expect(mockService.create).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe('createSelfHandler', (): void => {
        it('should call ImageUtils.saveEntityImages and service.createSelf, then handle success', async (): Promise<void> => {
            const mockLocations:{id:number, name:string}[] = [{ id: 1, name: 'Location 1' }];
            ImageUtils.saveEntityImages = jest.fn().mockResolvedValue(undefined);
            mockService.createSelf.mockResolvedValue(mockLocations);

            await controller.createSelfHandler(mockReq, mockRes, mockNext);

            expect(ImageUtils.saveEntityImages).toHaveBeenCalledWith(mockReq.body);
            expect(mockService.createSelf).toHaveBeenCalledWith(mockReq.body);
            expect(mockServiceResponse.setStatus).toHaveBeenCalledWith(HttpStatuses.HTTP_STATUS_CREATED);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith(mockLocations);
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it('should log the error and call next if an error occurs during createSelf or saveEntityImages', async (): Promise<void> => {
            const error = new Error('Create Self Error');
            ImageUtils.saveEntityImages = jest.fn().mockRejectedValue(error);

            await controller.createSelfHandler(mockReq, mockRes, mockNext);

            expect(logger.error).toHaveBeenCalledWith(`Failed to create location self with error: ${error.message}`);
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe('deleteHandler', (): void =>
    {
        it('should call service.delete and handle success', async (): Promise<void> =>
        {
            mockService.delete.mockResolvedValue({ success: true });
            await controller.deleteHandler(mockReq, mockRes, mockNext);

            expect(mockService.delete).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ success: true });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it('should handle errors and call next', async (): Promise<void> =>
        {
            const error = new Error('Delete Error');
            mockService.delete.mockRejectedValue(error);
            await controller.deleteHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe('updateHandler', (): void =>
    {
        it('should commit the transaction on success', async (): Promise<void> =>
        {
            mockService.update.mockResolvedValue({ id: 1, name: 'Updated' });
            const mockTransaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            };

            (PostgresManager.getInstance as jest.Mock).mockReturnValue({
                sequelize: { transaction: jest.fn().mockResolvedValue(mockTransaction) }
            });

            await controller.updateHandler(mockReq, mockRes, mockNext);

            expect(mockService.update).toHaveBeenCalled();
            expect(mockTransaction.commit).toHaveBeenCalled();
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({
                id: 1,
                name: 'Updated'
            });
        });

        it('should rollback the transaction on error', async (): Promise<void> =>
        {
            const error = new Error('Update Error');
            mockService.update.mockRejectedValue(error);
            const mockTransaction = {
                commit: jest.fn(),
                rollback: jest.fn()
            };

            (PostgresManager.getInstance as jest.Mock).mockReturnValue({
                sequelize: { transaction: jest.fn().mockResolvedValue(mockTransaction) }
            });

            await controller.updateHandler(mockReq, mockRes, mockNext);

            expect(mockService.update).toHaveBeenCalled();
            expect(mockTransaction.rollback).toHaveBeenCalled();
            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe('fetchByIdHandler', (): void =>
    {
        it('should call service.fetchById and handle success', async (): Promise<void> =>
        {
            mockService.fetchById.mockResolvedValue({ id: 1 });
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchById).toHaveBeenCalledWith(mockReq.params);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith({ id: 1 });
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it('should handle errors and call next', async (): Promise<void> =>
        {
            const error = new Error('Fetch Error');
            mockService.fetchById.mockRejectedValue(error);
            await controller.fetchByIdHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });

    describe('fetchAllHandler', (): void =>
    {
        it('should call service.fetchAll and handle success', async (): Promise<void> =>
        {
            mockService.fetchAll.mockResolvedValue({ data: [], pages: {} });
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockService.fetchAll).toHaveBeenCalledWith(mockReq.query);
            expect(mockServiceResponse.setOutcome).toHaveBeenCalledWith([], {});
            expect(mockServiceResponse.send).toHaveBeenCalled();
        });

        it('should handle errors and call next', async (): Promise<void> =>
        {
            const error = new Error('Fetch All Error');
            mockService.fetchAll.mockRejectedValue(error);
            await controller.fetchAllHandler(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalledWith(error);
        });
    });
});
