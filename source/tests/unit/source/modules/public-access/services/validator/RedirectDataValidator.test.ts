import {RedirectDataValidator} from "@modules/public-access/services/validator/RedirectDataValidator";
import joi, {ValidationResult} from "joi";

jest.mock("@utils/validator/SetupValidator", () => ({
    setupValidator: (data: any, schema: joi.ObjectSchema): ValidationResult<any> => schema.validate(data)
}));


describe("RedirectDataValidator", (): void => {
    let result: ValidationResult;
    const validData = {id: "f9e38b79-63d4-4c0f-813e-c8d1c2b9f80c"};

    it("should validate fetchByIdRequestBodySchema with valid data", (): void => {
        result = RedirectDataValidator.redirectQrAttributesValidate(validData);

        expect(result).toBeDefined();
    });
});
