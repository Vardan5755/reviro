import { validate } from "@common/middleware/ValidateMiddleware";
import { ValidationTargets } from "@common/io/ValidationTargets";
import { ValidationError } from "@errors/ValidationError";
import {  Request, Response } from "express";
import { ValidationResult } from "joi";

describe("validate middleware", ():void => {
    let mockValidator: jest.Mock;
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let mockNext: jest.Mock;

    beforeEach(():void => {
        mockValidator = jest.fn();
        mockRequest = {};
        mockResponse = {};
        mockNext = jest.fn();
    });

    it("should call next with ValidationError if validation fails", ():void => {
        const validationError = {
            message: "Invalid input",
            name: "ValidationError",
        };
        const mockValidationResult = {
            error: validationError,
            value: undefined,
        };
        mockValidator.mockReturnValue(mockValidationResult);

        const middleware = validate(mockValidator, ValidationTargets.BODY);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockValidator).toHaveBeenCalled();
        expect(mockNext).toHaveBeenCalledWith(new ValidationError(ValidationError.INPUT, validationError.message));
    });

    it("should set the validated value on the target and call next if validation succeeds", ():void => {
        const validatedValue = { key: "value" };
        const mockValidationResult: ValidationResult = {
            error: undefined,
            value: validatedValue,
        };
        mockValidator.mockReturnValue(mockValidationResult);

        mockRequest.body = {};
        const middleware = validate(mockValidator, ValidationTargets.BODY);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockValidator).toHaveBeenCalled();
        expect(mockRequest[ValidationTargets.BODY]).toEqual(validatedValue);
        expect(mockNext).toHaveBeenCalledWith();
    });

    it("should not overwrite existing target properties on the request object", ():void => {
        const validatedValue = { key: "value" };
        const mockValidationResult: ValidationResult = {
            error: undefined,
            value: validatedValue,
        };
        mockValidator.mockReturnValue(mockValidationResult);

        mockRequest.body = { existingKey: "existingValue" };
        const middleware = validate(mockValidator, ValidationTargets.BODY);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockRequest.body).toEqual(validatedValue);
        expect(mockNext).toHaveBeenCalledWith();
    });

    it("should handle other validation targets such as QUERY", ():void => {
        const validatedValue = { param: "value" };
        const mockValidationResult: ValidationResult = {
            error: undefined,
            value: validatedValue,
        };
        mockValidator.mockReturnValue(mockValidationResult);

        mockRequest.query = {};
        const middleware = validate(mockValidator, ValidationTargets.QUERY);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockValidator).toHaveBeenCalled();
        expect(mockRequest[ValidationTargets.QUERY]).toEqual(validatedValue);
        expect(mockNext).toHaveBeenCalledWith();
    });

    it("should handle empty validation results without errors", ():void => {
        const mockValidationResult: ValidationResult = {
            error: undefined,
            value: undefined,
        };
        mockValidator.mockReturnValue(mockValidationResult);

        const middleware = validate(mockValidator, ValidationTargets.BODY);
        middleware(mockRequest as Request, mockResponse as Response, mockNext);

        expect(mockValidator).toHaveBeenCalled();
        expect(mockRequest[ValidationTargets.BODY]).toBeUndefined();
        expect(mockNext).toHaveBeenCalledWith();
    });
});
