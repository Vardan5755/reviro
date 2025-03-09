import Group from "@config/db/models/Group";
import GroupPermission from "@config/db/models/GroupPermission";
import Role from "@config/db/models/Role";
import RolePermission from "@config/db/models/RolePermission";
import {
    IPermission
} from "@modules/auth-service/authorization/authorize/io/IPermission";
import {
    BelongsToMany,
    Column,
    DataType,
    Default,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface PermissionCreationAttributes extends Omit<IPermission, "permission_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Permission.
 * Each permission is associated with a Role and has a unique ID, name, and timestamps.
 */
@Table({ tableName: "permissions", timestamps: false })
export default class Permission extends Model<IPermission, PermissionCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare permission_id: string;

    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare tag: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare description: string;

    @Column({ type: DataType.STRING, allowNull: true, unique: true })
    declare label: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: true })
    declare is_editable: boolean;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare updated_at: number;

    @BelongsToMany(() => Role, {
        through: () => RolePermission,
        constraints: false
    })
    declare roles: Role[];

    @BelongsToMany(() => Group, {
        through: () => GroupPermission,
        constraints: false
    })
    declare groups: Group[];
}
