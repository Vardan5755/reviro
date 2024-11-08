import {
    Column,
    DataType,
    Default,
    HasMany,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Permission from "./Permission";
import Role from "./Role";

/**
 * Model representing a Group.
 * Each group can have multiple roles and permissions.
 */
@Table({ tableName: "groups", timestamps: false })
export default class Group extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        group_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        user_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        reviewer_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        name!: string;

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

    @HasMany(() => Role, {
        constraints: false,
        foreignKey: "group_id",
        foreignKeyConstraint: false
    })
        roles!: Role[];

    @HasMany(() => Permission, {
        constraints: false,
        foreignKey: "group_id",
        foreignKeyConstraint: false
    })
        permissions!: Permission[];
}
