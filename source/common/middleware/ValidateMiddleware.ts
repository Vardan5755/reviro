import { ValidationError } from "@errors/ValidationError";
import { NextFunction, Request, Response } from "express";
import { ValidationResult } from "joi";

/**
 * Creates a validation middleware using a given validator function.
 *
 * @param validator - A validation function that takes request body and returns a ValidationResult object.
 * @returns {Function} Express middleware function.
 */
export function validate(validator: (data: {} | {}[]) => ValidationResult): (req: Request, res: Response, next: NextFunction) => void
{
    return (req: Request, _res: Response, next: NextFunction): void =>
    {
        const validation: ValidationResult = validator(req.body);

        if (validation.error)
        {
            return next(new ValidationError(ValidationError.INPUT, validation.error.message));
        }

        next();
    };
}

