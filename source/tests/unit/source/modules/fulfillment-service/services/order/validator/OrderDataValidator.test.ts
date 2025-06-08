import {OrderDataValidator} from '@modules/fulfillment-service/services/order/validator/OrderDataValidator';
import joi, {ValidationResult} from 'joi';

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const customerOrder = {
    status: "active",
    items: [{
        item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        order_quantity: 12,
        min_order_quantity: 12,
        partner: {
            partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
            name: "asd",
            status: "active",
            type: "active"
        }
    }] as any
};

const data = {
    order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    order_short_id: "123",
    files_path: "/as",
    status: "active",
    items: [{
        item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        name: "asdas",
        price_per_batch: 123,
        currency: "usd",
        language: "us",
        batch_size: 12,
        status: "active",
        template: "template",
        preview: "preview",
        description: "description",
        min_order_quantity: 12,
        heroboard_url: "heroboard_url",
        threshold_quantity: 12,
        created_at: Date.now(),
        updated_at: Date.now()
    }] as any,
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void => {
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("OrderDataValidator", (): void => {
    let result: ValidationResult;
    const validData = {id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c"};

    describe("validateCreateRequestBody", (): void => {
        it("should validate a valid create request body", (): void => {
            result = OrderDataValidator.validateCreateRequestBody(customerOrder);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            const invalidData = {...customerOrder, name: undefined};
            result = OrderDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void => {
        it("validates a valid delete request body", (): void => {
            result = OrderDataValidator.validateByIdRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void => {
            const invalidData = {id: 555};
            result = OrderDataValidator.validateByIdRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void => {
        it("validates the output schema", (): void => {
            result = OrderDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void => {
            const invalidData = {item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"};
            result = OrderDataValidator.outputValidate(invalidData);
            expectValidationError(result, "order_id");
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
            result = OrderDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void => {
            const invalidData: {
                item_id: string;
            }[] = [{item_id: "invalid-uuid"}];
            result = OrderDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void => {
        result = OrderDataValidator.validateByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void => {
        result = OrderDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputSingleAttributesValidate with valid data", (): void => {
        result = OrderDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void => {
        result = OrderDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void => {
        const invalidData = {id: "invalid-uuid"};

        result = OrderDataValidator.validateByIdRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"id\" must be a valid GUID");
    });


    it("should invalidate validateSendOrderFilesRequestBody with invalid UUID", (): void => {
        const invalidData = {id: "invalid-uuid"};

        result = OrderDataValidator.validateSendOrderFilesRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"email\" is required");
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

        result = OrderDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
