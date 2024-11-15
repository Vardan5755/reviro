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
import Group from "./Group";
import Role from "./Role";

/**
 * Model representing a User.
 * Each user has a unique ID, first name, last name, email, location, and timestamps.
 */
@Table({ tableName: "users", timestamps: false })
export default class User extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    user_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    password!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    first_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    last_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    email!: string;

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

    @HasMany(() => Group, { foreignKey: "user_id", constraints: false })
    groups!: Group[];

    @HasMany(() => Role, { foreignKey: "user_id", constraints: false })
    roles!: Role[];
}
