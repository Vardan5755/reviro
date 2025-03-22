import { IAuthUserPayload } from "@config/auth/io/IAuth";
import { LoginTypes } from "@common/io/enum/LoginTypes";

describe("IAuthUserPayload Interface", (): void =>
{
    it("should create an object of type IAuthUserPayload with correct structure", (): void =>
    {
        const authUserPayload: IAuthUserPayload = {
            id: "12345",
            login_type: LoginTypes.CUSTOMER_LOGIN
        };

        expect(authUserPayload).toHaveProperty("id");
        expect(authUserPayload).toHaveProperty("login_type");
        expect(authUserPayload.id).toBe("12345");
        expect(authUserPayload.login_type).toBe(LoginTypes.CUSTOMER_LOGIN);
    });

    it("should enforce the correct login_type from LoginTypes enum", (): void =>
    {
        const validLoginTypes: LoginTypes[] = Object.values(LoginTypes);

        validLoginTypes.forEach((loginType: LoginTypes): void =>
        {
            const authUserPayload: IAuthUserPayload = {
                id: "12345",
                login_type: loginType
            };

            expect(authUserPayload.login_type).toBe(loginType);
        });
    });
});
