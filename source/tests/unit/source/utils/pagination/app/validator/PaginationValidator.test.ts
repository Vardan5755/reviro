import { PaginationValidator } from "@utils/pagination/app/validator/PaginationValidator";
import {ValidationResult} from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: jest.fn()
}));

describe("PaginationValidator", ():void => {
    const { setupValidator } = require("@utils/validator/SetupValidator");

    describe("validatePaginationInput", ():void => {
        it("should return valid result when input is correct", ():void => {
            const validData = {
                page: 1,
                limit: 10,
                sortBy: "name",
                fromCache: true,
                filters: "active",
                sortOrder: "ASC",
                search_value: "test"
            };

            setupValidator.mockReturnValue({
                value: validData,
                error: null
            });

            const result:ValidationResult = PaginationValidator.validatePaginationInput(validData);
            expect(result.error).toBeNull();
            expect(result.value).toEqual(validData);
        });

        it("should return default values for missing fields", ():void => {
            const invalidData = {};

            setupValidator.mockReturnValue({
                value: {
                    page: 1,
                    limit: 10,
                    sortBy: null,
                    fromCache: false,
                    filters: null,
                    sortOrder: "ASC",
                    search_value: undefined
                },
                error: null
            });

            const result:ValidationResult = PaginationValidator.validatePaginationInput(invalidData);
            expect(result.value.page).toBe(1);
            expect(result.value.limit).toBe(10);
            expect(result.value.sortBy).toBeNull();
            expect(result.value.fromCache).toBe(false);
            expect(result.value.filters).toBeNull();
            expect(result.value.sortOrder).toBe("ASC");
            expect(result.value.search_value).toBeUndefined();
        });

        it("should return validation error for invalid input", ():void => {
            const invalidData = {
                page: "invalid",
                limit: -10
            };

            setupValidator.mockReturnValue({
                value: null,
                error: {
                    details: [{ message: "page must be a number" }, { message: "limit must be a positive number" }]
                }
            });

            const result:ValidationResult = PaginationValidator.validatePaginationInput(invalidData);
            expect(result.error).toBeTruthy();
            expect(result.error.details[0].message).toBe("page must be a number");
            expect(result.error.details[1].message).toBe("limit must be a positive number");
        });
    });

    describe("paginationOutputSchema", ():void => {
        it("should validate pagination output schema with correct data", ():void => {
            const validOutput = {
                current: 1,
                hasNext: true,
                hasPrev: false,
                next: 2,
                prev: 0,
                total_pages: 5,
                total_items: 50
            };

            const { error } = PaginationValidator.paginationOutputSchema.validate(validOutput);
            expect(error).toBeUndefined();
        });

        it("should return error for invalid pagination output", ():void => {
            const invalidOutput = {
                current: "invalid",
                hasNext: true,
                hasPrev: false,
                next: 2,
                prev: 0,
                total_pages: 5,
                total_items: 50
            };

            const { error } = PaginationValidator.paginationOutputSchema.validate(invalidOutput);
            expect(error).toBeDefined();
            expect(error?.details[0]?.message).toBe('"current" must be a number');
        });
    });
});
