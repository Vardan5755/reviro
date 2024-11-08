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

/**
 * Model representing a Role.
 * Each role is associated with a Group, User and Permission and has a unique ID, name, description and timestamps.
 */
@Table({ tableName: "roles", timestamps: false })
export default class Role extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        role_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        user_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        reviewer_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        group_id!: string;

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

    @HasMany(() => Permission, {
        constraints: false,
        foreignKey: "permission_id",
        foreignKeyConstraint: false
    })
        permissions!: Permission[];
}
