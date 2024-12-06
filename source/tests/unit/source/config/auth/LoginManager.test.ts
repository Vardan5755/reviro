import { LoginManager } from "@config/auth/LoginManager";
import passport from "passport";
import { LoginTypes } from "@common/io/LoginTypes";
import { InstantiationError } from "@errors/InstantiationError";
import {
    UserManagementServiceImpl
} from "@modules/user-management-service/services/user/impl/UserManagementServiceImpl";
import { UserManagementService } from "@modules/user-management-service/services/user/UserManagementService";

jest.mock("passport", () => ({
    use: jest.fn(),
    serializeUser: jest.fn(),
    deserializeUser: jest.fn(),
    unuse: jest.fn()
}));

describe("LoginManager", (): void =>
{
    let loginManager: LoginManager;

    beforeEach((): void =>
    {
        loginManager = LoginManager.getInstance();
    });

    afterEach((): void =>
    {
        jest.clearAllMocks();
    });

    it("should throw error if instantiated directly", (): void =>
    {
        expect((): LoginManager => new LoginManager((): void =>
        {
        })).toThrow(InstantiationError);
    });

    it("should return the same instance when getInstance() is called multiple times", (): void =>
    {
        const instance1: LoginManager = LoginManager.getInstance();
        const instance2: LoginManager = LoginManager.getInstance();
        expect(instance1).toBe(instance2);
    });

    it("should initialize auth strategies and services on instantiation", (): void =>
    {
        expect((loginManager as any).authStrategies).toHaveLength(5);
        expect((loginManager as any).services.size).toBe(3);
    });

    it("should connect by configuring Passport strategies and serialization/deserialization", async (): Promise<void> =>
    {
        await loginManager.connect();

        expect(passport.use).toHaveBeenCalledTimes(5);
        expect(passport.serializeUser).toHaveBeenCalled();
        expect(passport.deserializeUser).toHaveBeenCalled();
    });

    it("should disconnect by removing Passport strategies", async (): Promise<void> =>
    {
        await loginManager.gracefulStop();

        expect(passport.unuse).toHaveBeenCalledTimes(5);
    });

    it("should deserialize user session correctly", async (): Promise<void> =>
    {
        const userPayload = { id: "123", login_type: LoginTypes.USER_LOGIN };
        const mockedEntity = { id: "123", name: "Test User" };
        const fetchByIdMock = jest.fn().mockResolvedValue(mockedEntity);

        (UserManagementServiceImpl.getInstance().fetchById as jest.Mock) = fetchByIdMock;

        const doneMock = jest.fn();
        await (loginManager as any).deserializeUser(userPayload, doneMock);

        expect(fetchByIdMock).toHaveBeenCalledWith({ id: "123" });
        expect(doneMock).toHaveBeenCalledWith(null, mockedEntity);
    });

    it("should handle errors during deserialization", async (): Promise<void> =>
    {
        const userPayload = { id: "123", login_type: LoginTypes.USER_LOGIN };
        const error = new Error("Deserialization error");

        const instance: UserManagementService = UserManagementServiceImpl.getInstance();
        instance.fetchById = jest.fn().mockRejectedValue(error);

        const doneMock = jest.fn();
        await (loginManager as any).deserializeUser(userPayload, doneMock);

        expect(doneMock).toHaveBeenCalledWith(error, null);
    });
});
