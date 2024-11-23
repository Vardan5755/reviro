import { UserLocalStrategy } from "@config/auth/local/strategies/UserLocalStrategy";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import { InstantiationError } from "@errors/InstantiationError";
import bcrypt from "bcrypt";
import { Strategy as LocalStrategy } from "passport-local";

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        info: jest.fn(),
        error: jest.fn()
    })
}));

jest.mock("bcrypt", () => ({
    compare: jest.fn()
}));

jest.mock("passport-local", () => ({
    Strategy: jest.fn().mockImplementation(function (): void
    {
        this.name = "local";
        this.authenticate = jest.fn();
    })
}));

jest.mock("@modules/user-management-service/services/user/impl/UserManagementServiceImpl", () => ({
    UserManagementServiceImpl: {
        getInstance: jest.fn()
    }
}));

describe("UserLocalStrategy", (): void =>
{
    let strategy: UserLocalStrategy;
    let mockService: any;
    let mockCompare: jest.Mock;

    beforeEach((): void =>
    {
        mockService = { fetchByEmail: jest.fn() };
        mockCompare = bcrypt.compare as jest.Mock;
        mockCompare.mockResolvedValueOnce(true);
        (UserManagementServiceImpl.getInstance as jest.Mock).mockReturnValue(mockService);
        strategy = UserLocalStrategy.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    describe("constructor", (): void =>
    {
        it("should throw InstantiationError if not using the getInstance method", (): void =>
        {
            expect((): UserLocalStrategy => new UserLocalStrategy((): void =>
            {
            })).toThrow(InstantiationError);
        });

        it("should allow creation through getInstance", (): void =>
        {
            expect(UserLocalStrategy.getInstance()).toBeInstanceOf(UserLocalStrategy);
        });
    });

    describe("getGoogleStrategy", (): void =>
    {
        it("should return LocalStrategy instance", (): void =>
        {
            const localStrategy: LocalStrategy = strategy.getStrategy();
            expect(localStrategy).toBeInstanceOf(LocalStrategy);
        });

        describe("getStrategyName", (): void =>
        {
            it("should return strategy name", (): void =>
            {
                expect(strategy.getStrategyName()).toBe("USER_LOCAL_STRATEGY");
            });
        });
    });
});
