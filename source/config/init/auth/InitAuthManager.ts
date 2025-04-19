import Customer from "@config/db/models/Customer";
import Partner from "@config/db/models/Partner";
import Permission from "@config/db/models/Permission";
import Role from "@config/db/models/Role";
import User from "@config/db/models/User";
import { PostgresManager } from "@config/db/PostgresManager";
import {
    IRoleTypes,
    NotEditablePermissions,
    PermissionDefinitions,
    RoleDefinitions
} from "@config/init/auth/AuthData";
import { ServiceManager } from "@config/ServiceManager";
import { InstantiationError } from "@errors/InstantiationError";
import { ServerError } from "@errors/ServerError";
import {
    IPermission
} from "@modules/auth-service/authorization/authorize/io/IPermission";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
import {
    IPartner
} from "@modules/fulfillment-service/services/partner/io/IPartner";
import { createLogger } from "@utils/logger/Log";
import { PasswordUtils } from "@utils/password/PasswordUtils";
import dotenv from "dotenv";
import process from "node:process";
import pino from "pino";
import { Transaction } from "sequelize";

const logger: pino.Logger = createLogger(module);

dotenv.config();

/**
 * InitAuthManager is a singleton class responsible for creating the predefined permissions and roles.
 */
export class InitAuthManager extends ServiceManager
{
    /**
     * The singleton instance of `InitAuthManager`.
     *
     * @private
     */
    private static instance: InitAuthManager;

    /**
     * Constructs a new instance of the `InitAuthManager` class.
     *
     * @param enforce - A function to enforce the Singleton pattern.
     * @throws Error if instantiated directly.
     */
    constructor(enforce: () => void)
    {
        super();

        if (enforce !== Enforce)
        {
            throw new InstantiationError(InstantiationError.NOT_INSTANTIABLE, "Error: Instantiation failed: Use InitAuthManager.getInstance() instead of new.");
        }
    }

    /**
     * Gets the single instance of the InitAuthManager class.
     * @returns The single instance of the InitAuthManager class.
     */
    public static getInstance(): InitAuthManager
    {
        if (!InitAuthManager.instance)
        {
            InitAuthManager.instance = new InitAuthManager(Enforce);
        }

        return InitAuthManager.instance;
    }

    /**
     * Create the predefined permissions and roles.
     */
    public async connect(): Promise<void>
    {
        return await PostgresManager.getInstance().sequelize.transaction((async (transaction: Transaction) =>
        {
            let permissions: number;

            try
            {
                permissions = await Permission.count();
            }
            catch (error)
            {
                throw new ServerError(ServerError.INTERNAL, `Unable to count permissions: ${error.message}`);
            }

            if (permissions > 0)
            {
                return;
            }

            return Promise.all([
                this.syncPermissionsAndRoles(transaction),
                this.createSuperAdminUser(transaction)
            ])
                .then(async (): Promise<void> =>
                {
                    logger.info("Successfully synced permissions and roles");
                    // TODO: Add the html body for the email later
                    // await EmailManager.getInstance().emailService.sendEmail({});
                })
                .catch(async (error): Promise<void> =>
                {
                    const errMessage: string = `Unable to sync permissions and roles: ${error.message}`;

                    logger.error(errMessage);
                    throw new ServerError(ServerError.INTERNAL, errMessage);
                });
        }));
    }

    /**
     * Gracefully stops the InitAuthManager.
     */
    public gracefulStop(): Promise<void>
    {
        return Promise.resolve();
    }

    /**
     * Sync the predefined permissions and roles.
     *
     * @param transaction - The transaction to use for the operation
     */
    private async syncPermissionsAndRoles(transaction: Transaction): Promise<void>
    {
        try
        {
            const permissionsToCreate = [];

            for (const definition of Object.values(PermissionDefinitions))
            {
                const { tag, values } = definition;

                for (const permission of values)
                {
                    const permissionToCreate: Partial<IPermission> = {
                        name: permission,
                        tag
                    };

                    if (NotEditablePermissions.includes(permission))
                    {
                        permissionToCreate.is_editable = false;
                    }

                    permissionsToCreate.push(permissionToCreate);
                }
            }

            await Permission.bulkCreate(permissionsToCreate, {
                ignoreDuplicates: true,
                transaction
            });

            const rolesToCreate: Partial<IRole>[] = Object.entries(RoleDefinitions).map(([
                roleName,
                roleDefinition
            ]): Partial<IRole> => ({
                name: roleName,
                is_editable: roleDefinition.is_editable as boolean
            }));

            await Role.bulkCreate(rolesToCreate, {
                ignoreDuplicates: true,
                transaction
            });

            const allPermissions: Permission[] = await Permission.findAll({ transaction });
            const allRoles: Role[] = await Role.findAll({ transaction });

            for (const [
                roleName,
                roleDefinition
            ] of Object.entries(RoleDefinitions))
            {
                const role: Role = allRoles.find((r: Role): boolean => r.name === roleName);

                if (!role)
                {
                    continue;
                }

                const rolePermissions: Permission[] = allPermissions
                    .filter((permission: Permission): boolean => (roleDefinition.permissions as Array<string>).includes(permission.name));

                await role.$set("permissions", rolePermissions, { transaction });
            }
        }
        catch (error)
        {
            const errMessage = `Failed to sync permissions and roles: ${error.message}`;
            logger.error(errMessage);
            throw new ServerError(ServerError.INTERNAL, errMessage);
        }
    }

    /**
     * Create the super admin user.
     *
     * @param transaction - The transaction to use for the operation
     */
    private async createSuperAdminUser(transaction: Transaction): Promise<void>
    {
        try
        {
            const superAdmin: User = await User.create({
                password: (await PasswordUtils.generatePassword("12345678")).hashedPassword,
                first_name: "Super",
                last_name: "Admin",
                is_active: true,
                gender: "male",
                title: "Mr",
                email: "superadmin@gmail.com"
            }, { transaction });

            const techSuperAdmin: User = await User.create({
                password: (await PasswordUtils.generatePassword("12345678")).hashedPassword,
                first_name: "Tech Super",
                last_name: "Admin",
                is_active: true,
                is_editable: false,
                gender: "male",
                title: "Mr",
                email: "levon.safaryan@reviro.co"
            }, { transaction });

            const roleSuperAdmin: Role = await Role.findOne({
                where: { name: IRoleTypes.SuperAdmin },
                transaction
            });

            const roleTechSuperAdmin: Role = await Role.findOne({
                where: { name: IRoleTypes.TechSuperAdmin },
                transaction
            });

            if (process.env.NODE_ENV !== "production")
            {
                // TODO: this are just a test users, remove them later
                const testSuperAdmin: User = await User.create({
                    password: (await PasswordUtils.generatePassword("12345678")).hashedPassword,
                    first_name: "Ernest",
                    last_name: "Chakhoyan",
                    is_active: true,
                    gender: "female",
                    title: "Ms",
                    email: "ernest.chakhoyan@reviro.co"
                }, { transaction });

                const testSuperAdmin2: User = await User.create({
                    password: (await PasswordUtils.generatePassword("12345678")).hashedPassword,
                    first_name: "Test",
                    last_name: "User",
                    is_active: true,
                    gender: "male",
                    title: "Mr",
                    email: "test@reviro.co"
                }, { transaction });

                const partners: Partner[] = await Partner.findAll({ limit: 1 });
                const warehouseAgent: User = await User.create({
                    password: (await PasswordUtils.generatePassword("12345678")).hashedPassword,
                    first_name: "Warehouse",
                    last_name: "Agent",
                    is_active: true,
                    is_editable: true,
                    partner_id: partners[0].toJSON<IPartner>().partner_id,
                    gender: "male",
                    title: "Mr",
                    email: "warehouseagent@gmail.co"
                }, { transaction });

                const customer: Customer = await Customer.findOne({
                    where: { email: "ernest.chakhoyan@reviro.co" }
                });

                const roleCustomer: Role = await Role.findOne({
                    where: { name: IRoleTypes.Customer },
                    transaction
                });

                const roleWarehouseAgent: Role = await Role.findOne({
                    where: { name: IRoleTypes.WarehouseAgent },
                    transaction
                });

                await testSuperAdmin.$set("roles", [roleSuperAdmin], { transaction });
                await testSuperAdmin2.$set("roles", [roleSuperAdmin], { transaction });
                await customer.$set("roles", [roleCustomer], { transaction });
                await warehouseAgent.$set("roles", [roleWarehouseAgent], { transaction });
            }

            await techSuperAdmin.$set("roles", [roleTechSuperAdmin], { transaction });
            await superAdmin.$set("roles", [roleSuperAdmin], { transaction });
        }
        catch (error)
        {
            logger.error(`Failed to create super admin user with error: ${error.message}`);
            throw error;
        }
    }
}

/**
 * Enforces the Singleton pattern.
 */
function Enforce(): void
{
}
