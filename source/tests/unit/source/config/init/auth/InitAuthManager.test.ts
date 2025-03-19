import { InitAuthManager } from "@config/init/auth/InitAuthManager";
import Permission from "@config/db/models/Permission";
import { Transaction } from "sequelize";
import Role from "@config/db/models/Role";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import User from "@config/db/models/User";
import Customer from "@config/db/models/Customer";
import pino from "pino";
import { createLogger } from "@utils/logger/Log";
import { EmailManager } from "@config/messaging/email/EmailManager";
import { PostgresManager } from "@config/db/PostgresManager";
import { ServerError } from "@errors/ServerError";
import Partner from "@config/db/models/Partner";

const logger: pino.Logger = createLogger(module);
jest.mock("@config/db/PostgresManager", () =>
{
    return {
        PostgresManager: {
            getInstance: jest.fn().mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockResolvedValue({
                        commit: jest.fn(),
                        rollback: jest.fn()
                    })
                }
            })
        }
    };
});

jest.mock("@config/messaging/email/EmailManager", () =>
{
    return {
        EmailManager: {
            getInstance: jest.fn().mockReturnValue({
                emailService: {
                    sendEmail: jest.fn()
                }
            })
        }
    };
});

jest.mock("@config/db/models/Permission", () => ({
    count: jest.fn(),
    bulkCreate: jest.fn(),
    findAll: jest.fn(),
    Permission: jest.fn().mockImplementation(() => ({
        $set: jest.fn()
    }))
}));

jest.mock("@config/db/models/Role", () =>
{
    return {
        bulkCreate: jest.fn(),
        findAll: jest.fn(),
        findOne: jest.fn(),
        Role: jest.fn().mockImplementation(() => ({
            $set: jest.fn()
        }))
    };
});

jest.mock("@config/db/models/User", () => ({
    create: jest.fn(),
    findOne: jest.fn()
}));

jest.mock("@utils/password/PasswordUtils", () => ({
    PasswordUtils: {
        generatePassword: jest.fn().mockResolvedValue({
            hashedPassword: "hashed12345678"
        })
    }
}));

jest.mock("@config/db/models/Customer", () => ({
    create: jest.fn(),
    findOne: jest.fn()
}));

jest.mock("@config/db/models/Partner", () => ({
    create: jest.fn(),
    findOne: jest.fn(),
    findAll: jest.fn()
}));

jest.mock("@errors/ServerError", () =>
{
    return {
        ServerError: jest.fn().mockImplementation(() => ({
            message: "Server error",
            code: 500
        }))
    };
});

jest.mock("@utils/logger/Log", () => ({
    createLogger: jest.fn().mockReturnValue({
        warn: jest.fn(),
        error: jest.fn(),
        info: jest.fn()
    })
}));

describe("InitAuthManager", (): void =>
{
    let transaction: Transaction;
    const instance: InitAuthManager = InitAuthManager.getInstance();

    beforeEach((): void =>
    {
        transaction = {
            commit: jest.fn(),
            rollback: jest.fn()
        } as unknown as Transaction;
    });

    test("should throw an error if instantiated directly", (): void =>
    {
        expect((): void =>
        {
            new InitAuthManager((): void =>
            {
            });
        }).toThrow("Error: Instantiation failed: Use InitAuthManager.getInstance() instead of new.");
    });

    test("should return the same instance from getInstance", (): void =>
    {
        const instance1: InitAuthManager = InitAuthManager.getInstance();
        const instance2: InitAuthManager = InitAuthManager.getInstance();

        expect(instance1).toBe(instance2);
    });

    test("should resolve the promise in gracefulStop", async (): Promise<void> =>
    {
        await expect(instance.gracefulStop()).resolves.toBeUndefined();
    });

    describe("InitAuthManager - syncPermissionsAndRoles", (): void =>
    {
        test("should sync permissions and roles successfully", async (): Promise<void> =>
        {
            const permissionsToCreate: { name: string; tag: string }[] = [
                { name: "permission1", tag: "tag1" },
                { name: "permission2", tag: "tag2" }
            ];
            const rolesToCreate: { name: string; is_editable: boolean }[] = [
                { name: "Super Admin", is_editable: true },
                { is_editable: false, name: "Tech Super Admin" },
                { name: "Customer", is_editable: false },
                { name: "Admin", is_editable: true },
                { name: "Fulfillment Agent", is_editable: true },
                { name: "Reviewer", is_editable: false }
            ];
            const allPermissions: { name: string }[] = [
                { name: "permission1" },
                { name: "permission2" }
            ];
            const allRoles = [
                { name: "SuperAdmin", $set: jest.fn() },
                { name: "Customer", $set: jest.fn() }
            ];

            (Permission.bulkCreate as jest.Mock).mockResolvedValue(permissionsToCreate);
            (Role.bulkCreate as jest.Mock).mockResolvedValue(rolesToCreate);
            (Permission.findAll as jest.Mock).mockResolvedValue(allPermissions);
            (Role.findAll as jest.Mock).mockResolvedValue(allRoles);

            await instance["syncPermissionsAndRoles"](transaction);

            expect(Permission.bulkCreate).toHaveBeenCalled();
            expect(Role.bulkCreate).toHaveBeenCalledWith(
                expect.arrayContaining([
                    expect.objectContaining({ name: "Super Admin", is_editable: true }),
                    expect.objectContaining({ name: "Tech Super Admin", is_editable: false }),
                    expect.objectContaining({ name: "Customer", is_editable: false }),
                    expect.objectContaining({ name: "Admin", is_editable: true }),
                    expect.objectContaining({ name: "Fulfillment Agent", is_editable: true }),
                    expect.objectContaining({ name: "Reviewer", is_editable: false })
                ]),
                { ignoreDuplicates: true, transaction }
            );

            expect(Permission.findAll).toHaveBeenCalledWith({ transaction });
            expect(Role.findAll).toHaveBeenCalledWith({ transaction });

            expect(allRoles[1].$set).toHaveBeenCalledTimes(1);
        });

        test("should handle error when syncing permissions and roles fails", async (): Promise<void> =>
        {
            (Permission.bulkCreate as jest.Mock).mockResolvedValue([]);
            (Role.bulkCreate as jest.Mock).mockResolvedValue([]);

            const error = new ServerError(ServerError.INTERNAL, "Server error");
            (Permission.findAll as jest.Mock).mockRejectedValue(error);

            await expect(instance["syncPermissionsAndRoles"](transaction))
                .rejects
                .toHaveProperty("message", "Server error");
        });
    });

    describe("createSuperAdminUser", (): void =>
    {
        const mockSet = jest.fn();
        test("should create test super admin users, customers, and assign roles", async (): Promise<void> =>
        {
            const mockPartner = {
                toJSON: jest.fn().mockReturnValue({
                    partner_id: "some-partner-id"
                })
            };

            const mockWarehouseAgent = {
                $set: jest.fn()
            };

            (User.create as jest.Mock)
                .mockResolvedValueOnce({
                    $set: mockSet
                })
                .mockResolvedValueOnce({
                    $set: mockSet
                })
                .mockResolvedValueOnce({
                    $set: mockSet
                })
                .mockResolvedValueOnce({
                    $set: mockSet
                })
                .mockResolvedValueOnce(mockWarehouseAgent);

            (Customer.findOne as jest.Mock)
                .mockResolvedValueOnce({ $set: jest.fn() })
                .mockResolvedValueOnce({ $set: jest.fn() })
                .mockResolvedValueOnce({ $set: jest.fn() });

            (Role.findOne as jest.Mock)
                .mockResolvedValueOnce({ name: "SuperAdmin", $set: jest.fn() })
                .mockResolvedValueOnce({ name: "Customer", $set: jest.fn() })
                .mockResolvedValueOnce({ name: "WarehouseAgent", $set: jest.fn() });

            (Partner.findAll as jest.Mock)
                .mockResolvedValueOnce([mockPartner]);

            await instance["createSuperAdminUser"](transaction);

            expect(User.create).toHaveBeenCalledTimes(5);
            expect(Customer.findOne).toHaveBeenCalled();
            expect(Role.findOne).toHaveBeenCalledTimes(4);

            expect(mockSet).toHaveBeenCalled();

            expect(mockWarehouseAgent.$set).toHaveBeenCalled();
        });

        test("should create super admin and test users, assign roles, and handle errors", async (): Promise<void> =>
        {
            (User.create as jest.Mock).mockResolvedValueOnce({
                $set: mockSet
            }).mockResolvedValueOnce({
                $set: mockSet
            }).mockResolvedValueOnce({
                $set: mockSet
            }).mockResolvedValueOnce({
                $set: mockSet
            });

            (Customer.findOne as jest.Mock).mockResolvedValueOnce({
                $set: jest.fn()
            }).mockResolvedValueOnce({
                $set: jest.fn()
            });

            (Role.findOne as jest.Mock).mockResolvedValueOnce({
                $set: jest.fn()
            }).mockResolvedValueOnce({
                $set: jest.fn()
            });

            (PasswordUtils.generatePassword as jest.Mock).mockRejectedValueOnce(new Error("Password error"));

            await expect(instance["createSuperAdminUser"](transaction)).rejects.toThrow("Password error");
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("Failed to create super admin user"));
        });
    });

    describe("InitAuthManager - connect", (): void =>
    {
        beforeEach((): void =>
        {
            (PostgresManager.getInstance as jest.Mock).mockReturnValue({
                sequelize: {
                    transaction: jest.fn().mockImplementation((fn: any): any => fn(transaction))
                }
            });

            jest.spyOn(instance as any, "syncPermissionsAndRoles").mockResolvedValue(undefined);
            (Permission.count as jest.Mock).mockResolvedValue(0);
            jest.spyOn(instance as any, "createSuperAdminUser").mockResolvedValue(undefined);
            (EmailManager.getInstance as jest.Mock).mockReturnValue({
                emailService: {
                    sendEmail: jest.fn()
                }
            });
        });

        test("should not sync permissions and roles when permissions already exist", async (): Promise<void> =>
        {
            (Permission.count as jest.Mock).mockResolvedValue(1);

            const syncPermissionsSpy = jest.spyOn(instance as any, "syncPermissionsAndRoles").mockImplementation(jest.fn());
            const createSuperAdminUserSpy = jest.spyOn(instance as any, "createSuperAdminUser").mockImplementation(jest.fn());

            await instance.connect();

            expect(syncPermissionsSpy).not.toHaveBeenCalled();
            expect(createSuperAdminUserSpy).not.toHaveBeenCalled();
        });

        test("should sync permissions and roles when no permissions exist", async (): Promise<void> =>
        {
            const syncPermissionsSpy = jest.spyOn(instance as any, "syncPermissionsAndRoles");
            const createSuperAdminUserSpy = jest.spyOn(instance as any, "createSuperAdminUser");

            await instance.connect();

            expect(syncPermissionsSpy).toHaveBeenCalledTimes(1);
            expect(createSuperAdminUserSpy).toHaveBeenCalledTimes(1);
            expect(logger.info).toHaveBeenCalledWith("Successfully synced permissions and roles");
        });

        test("should handle error when syncPermissionsAndRoles fails", async (): Promise<void> =>
        {
            jest.spyOn(instance as any, "syncPermissionsAndRoles").mockRejectedValue(new Error("Sync error"));

            await expect(instance.connect()).rejects.toMatchObject({
                message: "Server error",
                code: 500
            });

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining("Unable to sync permissions and roles: Sync error"));
        });

        test("should handle error when Permission.count fails", async (): Promise<void> =>
        {
            (Permission.count as jest.Mock).mockRejectedValue(new Error("Count error"));

            await expect(instance.connect()).rejects.toMatchObject({
                message: "Server error",
                code: 500
            });
        });
    });
});
