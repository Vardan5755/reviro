import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    HasMany,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Group from "./Group";
import User from "./User";
import Permission from "./Permission";
import Customer from "./Customer";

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

    @ForeignKey(() => User)
    @Column({ type: DataType.STRING, allowNull: true })
        user_id!: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: true })
        customer_id!: string;

    @ForeignKey(() => Group)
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

    @BelongsTo(() => User)
        users!: User[];

    @BelongsTo(() => Group)
        groups!: Group[];

    @HasMany(() => Permission)
        permissions!: Permission[];
}
