import Group from "@config/db/models/Group";
import GroupPermission from "@config/db/models/GroupPermission";
import Role from "@config/db/models/Role";
import RolePermission from "@config/db/models/RolePermission";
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

/**
 * Model representing a Permission.
 * Each permission is associated with a Role and has a unique ID, name, and timestamps.
 */
@Table({ tableName: "permissions", timestamps: false })
export default class Permission extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare permission_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare tag: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare description: string;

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
    roles: Role[];

    @BelongsToMany(() => Group, {
        through: () => GroupPermission,
        constraints: false
    })
    groups: Group[];
}
