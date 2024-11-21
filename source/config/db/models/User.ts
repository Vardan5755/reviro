import UserGroup from "@config/db/models/UserGroup";
import UserRole from "@config/db/models/UserRole";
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
    declare user_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare password: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare first_name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare last_name: string;

    @Column({ type: DataType.BLOB("long"), allowNull: true })
    declare image: string;

    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare email: string;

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

    @BelongsToMany(() => Group, {
        through: () => UserGroup,
        constraints: false
    })
    groups: Group[];

    @BelongsToMany(() => Role, {
        through: () => UserRole,
        constraints: false
    })
    roles: Role[];
}
