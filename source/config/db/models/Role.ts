import Customer from "@config/db/models/Customer";
import Group from "@config/db/models/Group";
import Reviewer from "@config/db/models/Reviewer";
import User from "@config/db/models/User";
import {
    BelongsTo,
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

    @HasMany(() => Permission, { foreignKey: "role_id", constraints: false })
    permissions!: Permission[];

    @BelongsTo(() => Group, { foreignKey: "group_id", constraints: false })
    group!: Group;

    @BelongsTo(() => Customer, {
        foreignKey: "customer_id",
        constraints: false
    })
    customer!: Customer;

    @BelongsTo(() => User, { foreignKey: "user_id", constraints: false })
    user!: User;

    @BelongsTo(() => Reviewer, {
        foreignKey: "reviewer_id",
        constraints: false
    })
    reviewer!: Reviewer;
}
