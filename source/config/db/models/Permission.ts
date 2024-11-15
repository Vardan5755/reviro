import Group from "@config/db/models/Group";
import Role from "@config/db/models/Role";
import {
    BelongsTo,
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
    permission_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    group_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    role_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    name!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    tag!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    description!: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    created_at!: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    updated_at!: number;

    @BelongsTo(() => Role, { foreignKey: "role_id", constraints: false })
    role!: Role;

    @BelongsTo(() => Group, { foreignKey: "group_id", constraints: false })
    group!: Group;
}
