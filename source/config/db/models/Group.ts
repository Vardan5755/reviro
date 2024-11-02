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
import User from "./User";
import Role from "./Role";
import Permission from "./Permission";
import Customer from "./Customer";

/**
 * Model representing a Group.
 * Each group is associated with a User and has a unique ID, name, description, and timestamps.
 */
@Table({ tableName: "groups", timestamps: false })
export default class Group extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        group_id!: string;

    @ForeignKey(() => User)
    @Column({ type: DataType.STRING, allowNull: true })
        user_id!: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: true })
        customer_id!: string;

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
        users!: User;

    @BelongsTo(() => Customer)
        customers!: Customer;

    @HasMany(() => Role)
        roles!: Role[];

    @HasMany(() => Permission)
        permissions!: Permission[];
}
