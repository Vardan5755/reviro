import { CustomerLocalStrategy } from "@config/auth/local/strategies/CustomerLocalStrategy";
import { InstantiationError } from "@errors/InstantiationError";
import { CustomerServiceImpl } from "@modules/user-service/services/customer/impl/CustomerServiceImpl";
import bcrypt from "bcrypt";
import { Profile } from "passport-google-oauth20";
import { Strategy as LocalStrategy } from "passport-local";
import {LoginDataValidator} from "../../../../../../../modules/auth-service/controllers/validator/LoginDataValidator";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.mock("bcrypt", () => ({
    compare: jest.fn()
}));

jest.mock("passport-google-oauth20", () => ({
    Strategy: jest.fn().mockImplementation((options: any, verify: any) => ({
        name: "google",
        authenticate: jest.fn().mockImplementation((req: any, options: any): void =>
        {
            const mockProfile: Profile = {
                id: "test-id",
                displayName: "Test User",
                name: { familyName: "User", givenName: "Test" },
                emails: [{ value: "test@example.com", verified: true }],
                photos: [{ value: "test-photo-url" }],
                provider: "google",
                _json: {
                    iss: "https://accounts.google.com",
                    aud: "1234987819200.apps.googleusercontent.com",
                    sub: "10769150350006150715113082367",
                    iat: 1353601026,
                    exp: 1353604926,
                    email: "test@example.com",
                    email_verified: true,
                    given_name: "Test",
                    family_name: "User",
                    name: "Test User",
                    picture: "test-photo-url"
                },
                profileUrl: "",
                _raw: ""
            };
            verify("accessToken", "refreshToken", mockProfile, (err: Error | null): void =>
            {
                if (err)
                {
                    options.done(err, null);
                }
            });
        })
    }))
}));

jest.mock("@modules/user-service/services/customer/impl/CustomerServiceImpl", () => ({
    CustomerServiceImpl: {
        getInstance: jest.fn()
    }
}));

jest.mock("passport-local", () => ({
    Strategy: jest.fn().mockImplementation(function (): void {
        this.name = "local";
        this.authenticate = jest.fn();
    }),
    LocalStrategy: jest.fn().mockImplementation((options, verifyCallback) => {
        return {
            authenticate: (req, options, done) => {
                console.log('LocalStrategy options:', options);
                const validationResult = LoginDataValidator.validateBasicLoginRequestBody(req.body);
                if (validationResult.error) {
                    return done(validationResult.error);
                }
                const mockCustomer = { customer_id: '123', password: 'hashedpassword' };
                verifyCallback(null, mockCustomer);
                done(null, mockCustomer);
            }
        };
    })
}));

describe("CustomerLocalStrategy", (): void => {
    let strategy: CustomerLocalStrategy;
    let mockService: any;
    let mockCompare: jest.Mock;
    beforeEach((): void => {
        mockService = { fetchByEmail: jest.fn() };
        mockCompare = bcrypt.compare as jest.Mock;
        mockCompare.mockResolvedValueOnce(true);
        (CustomerServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        strategy = CustomerLocalStrategy.getInstance();
    });

    afterEach((): void => {
        jest.clearAllMocks();
    });

    describe("constructor", (): void => {
        it("should throw InstantiationError if not using the getInstance method", (): void => {
            expect((): CustomerLocalStrategy => new CustomerLocalStrategy((): void => {})).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void => {
            expect(CustomerLocalStrategy.getInstance()).toBeInstanceOf(CustomerLocalStrategy);
        });
    });

    describe("getGoogleStrategy", (): void => {
        it("should return LocalStrategy instance", (): void => {
            const localStrategy: LocalStrategy = strategy.getStrategy();
            expect(localStrategy).toBeInstanceOf(LocalStrategy);
        });

        describe("getStrategyName", (): void => {
            it("should return strategy name", (): void => {
                expect(strategy.getStrategyName()).toBe("CUSTOMER_LOCAL_STRATEGY");
            });
        });
    });
});

