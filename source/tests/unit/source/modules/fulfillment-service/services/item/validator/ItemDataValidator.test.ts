import {SupportedCurrency} from '@common/io/enum/Currency';
import {SupportedLanguage} from '@common/io/enum/Language';
import {ItemDataValidator} from '@modules/fulfillment-service/services/item/validator/ItemDataValidator';
import joi, {ValidationResult} from 'joi';

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const item = {
    name: "name",
    price_per_batch: 1,
    currency: SupportedCurrency.EUR,
    language: SupportedLanguage.GERMAN,
    batch_size: 3,
    status: "true",
    template: "/image",
    preview: "/image",
    heroboard_url: "http://example.com",
    min_order_quantity: 1,
    partners: [
        {
            partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"
        }
    ],
    threshold_quantity: 1
};

const data = {
    item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
    name: "name",
    price_per_batch: 1,
    currency: SupportedCurrency.EUR,
    language: SupportedLanguage.GERMAN,
    batch_size: 3,
    status: "true",
    template: "/image",
    preview: "/image",
    heroboard_url: "http://example.com",
    min_order_quantity: 1,
    threshold_quantity: 1,
    partners: [
        {
            partner_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd",
            name: "name",
            status: "true",
            type: 'type',
            created_at: Date.now(),
            updated_at: Date.now()
        }
    ],
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void => {
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("ItemDataValidator", (): void => {
    let result: ValidationResult;
    const validData = {id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c"};

    describe("validateCreateRequestBody", (): void => {
        it("should validate a valid create request body", (): void => {
            result = ItemDataValidator.validateCreateRequestBody(item);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            const invalidData = {...item, name: undefined};
            result = ItemDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void => {
        it("validates a valid delete request body", (): void => {
            result = ItemDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void => {
            const invalidData = {id: 555};
            result = ItemDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void => {
        it("validates the output schema", (): void => {
            result = ItemDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void => {
            const invalidData = {item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"};
            result = ItemDataValidator.outputValidate(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("outputArrayValidation", (): void => {
        const outputData = {
            data: [data],
            pages: {
                current: 1,
                hasNext: false,
                total_pages: 1,
                total_items: 1,
                hasPrev: false,
                prev: 1,
                next: 2
            }
        };

        it("validates an array of reviewer outputs", (): void => {
            result = ItemDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void => {
            const invalidData: {
                item_id: string;
            }[] = [{item_id: "invalid-uuid"}];
            result = ItemDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void => {
        result = ItemDataValidator.validateFetchByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void => {
        result = ItemDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputSingleAttributesValidate with valid data", (): void => {
        result = ItemDataValidator.outputSingleAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void => {
        result = ItemDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });


    it("should validate validateFetchByIdsRequestBody with valid data", (): void => {
        result = ItemDataValidator.validateFetchByIdsRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputPaginatedInventoryValidate with valid data", (): void => {
        result = ItemDataValidator.outputPaginatedInventoryValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputPlainInventoryValidate with valid data", (): void => {
        result = ItemDataValidator.outputPlainInventoryValidate([]);

        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void => {
        const invalidData = {id: "invalid-uuid"};

        result = ItemDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"id\" must be a valid GUID");
    });

    it("should validate updateRequestBodySchema with valid data", (): void => {
        const validData = {
            id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            name: "Updated Company Name",
            image: null,
            website: "http://newexample.com",
            nature_of_business: "Tech",
            size: "Medium",
            billing: {}
        };

        result = ItemDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
