import {
    CustomerOrderDataValidator
} from '@modules/fulfillment-service/services/customer-order/validator/CustomerOrderDataValidator';
import joi, {ValidationResult} from 'joi';

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));

const customerOrder = {
    customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    company_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    location_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    priority: "1-7",
    status: "active",
    items: [{
        item_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        batch_size: 2,
        order_quantity: 12
    }] as any
};

const data = {
    customer_order_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    customer_order_short_id: "123",
    company_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    location_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
    priority: "1-7",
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
    customer: {
        customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        customer_call_date: 123,
        customer_short_id: "123",
        first_name: "asdas",
        last_name: "asdas",
        email: "asdas@gmail.com",
        gender: "male",
        stripe_account: "reviro",
        created_at: Date.now(),
        updated_at: Date.now()
    },
    company: {
        company_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        stripe_account: "reviro",
        created_at: Date.now(),
        updated_at: Date.now()
    },
    location: {
        location_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        customer_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        company_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        slug: "asdas",
        created_at: Date.now(),
        updated_at: Date.now()
    },
    partner: {
        partner_id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c",
        name: "asda",
        status: "active",
        type: "type",
        created_at: Date.now(),
        updated_at: Date.now()
    },
    created_at: Date.now(),
    updated_at: Date.now()
};

const expectValidationError = (result: any, messageFragment: string): void => {
    expect(result.error).toBeDefined();
    expect(result.error.details[0].message).toContain(messageFragment);
};

describe("CustomerOrderDataValidator", (): void => {
    let result: ValidationResult;
    const validData = {id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c"};

    describe("validateCreateRequestBody", (): void => {
        it("should validate a valid create request body", (): void => {
            result = CustomerOrderDataValidator.validateCreateRequestBody(customerOrder);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required field", (): void => {
            const invalidData = {...customerOrder, name: undefined};
            result = CustomerOrderDataValidator.validateCreateRequestBody(invalidData);
            expectValidationError(result, "name");
        });
    });

    describe("validateDeleteRequestBody", (): void => {
        it("validates a valid delete request body", (): void => {
            result = CustomerOrderDataValidator.validateDeleteRequestBody(validData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid id", (): void => {
            const invalidData = {id: 555};
            result = CustomerOrderDataValidator.validateDeleteRequestBody(invalidData);
            expectValidationError(result, "id");
        });
    });

    describe("outputValidation", (): void => {
        it("validates the output schema", (): void => {
            result = CustomerOrderDataValidator.outputValidate(data);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for missing required fields", (): void => {
            const invalidData = {item_id: "380efe7c-5fb3-4b62-a955-7d3f96b983cd"};
            result = CustomerOrderDataValidator.outputValidate(invalidData);
            expectValidationError(result, "customer_order_id");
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
            result = CustomerOrderDataValidator.outputArrayValidate(outputData);
            expect(result.error).toBeUndefined();
        });

        it("returns an error for invalid array data", (): void => {
            const invalidData: {
                item_id: string;
            }[] = [{item_id: "invalid-uuid"}];
            result = CustomerOrderDataValidator.outputArrayValidate(invalidData);

            expect(result.error).toBeDefined();
            expect(result.error.details[0].message).toContain("must be of type object");
        });
    });

    it("should validate fetchByIdRequestBodySchema with valid data", (): void => {
        result = CustomerOrderDataValidator.validateFetchByIdRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateUpdateRequestParams with valid data", (): void => {
        result = CustomerOrderDataValidator.validateUpdateRequestParams(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputSingleAttributesValidate with valid data", (): void => {
        result = CustomerOrderDataValidator.outputSingleAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate outputAttributesValidate with valid data", (): void => {
        result = CustomerOrderDataValidator.outputAttributesValidate(validData);

        expect(result).toBeDefined();
    });

    it("should validate validateBulkUpdateStatusRequestBody with valid data", (): void => {
        result = CustomerOrderDataValidator.validateBulkUpdateStatusRequestBody(validData);

        expect(result).toBeDefined();
    });

    it("should invalidate fetchByIdRequestBodySchema with invalid UUID", (): void => {
        const invalidData = {id: "invalid-uuid"};

        result = CustomerOrderDataValidator.validateFetchByIdRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"id\" must be a valid GUID");
    });

    it("should invalidate validateAssignBatchesRequestBody with invalid boyd", (): void => {
        const invalidData = {id: "invalid-uuid"};

        result = CustomerOrderDataValidator.validateAssignBatchesRequestBody(invalidData);
        expect(result.error).not.toBeNull();
        expect(result.error.details[0].message).toContain("\"redirect_url\" is required");
    });

    it("should invalidate validateAssignBatchesRequestParams with invalid UUID", (): void => {
        const invalidData = {id: "invalid-uuid"};

        result = CustomerOrderDataValidator.validateAssignBatchesRequestParams(invalidData);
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

        result = CustomerOrderDataValidator.validateUpdateRequestBody(validData);
        expect(result).toBeDefined();
    });
});
