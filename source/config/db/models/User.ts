import Partner from "@config/db/models/Partner";
import UserGroup from "@config/db/models/UserGroup";
import UserRole from "@config/db/models/UserRole";
import { IUser } from "@modules/user-service/services/io/IUser";
import {
    BelongsTo,
    BelongsToMany,
    Column,
    DataType,
    Default,
    ForeignKey,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Group from "./Group";
import Role from "./Role";

interface UserCreationAttributes extends Omit<IUser, "user_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a User.
 * Each user has a unique ID, first name, last name, email, location, and timestamps.
 */
@Table({ tableName: "users", timestamps: false })
export default class User extends Model<IUser, UserCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare user_id: string;

    @Index
    @Column({ type: DataType.STRING })
    declare parent_id: string;

    @ForeignKey(() => Partner)
    @Index
    @Column({ type: DataType.STRING })
    declare partner_id: string;

    @Index
    @Column({ type: DataType.STRING, unique: true })
    declare google_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare first_name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare last_name: string;

    @Column({ type: DataType.STRING })
    declare password: string;

    @Column({ type: DataType.STRING })
    declare gender: string;

    @Column({ type: DataType.STRING })
    declare title: string;

    @Column({ type: DataType.STRING })
    declare phone_number: string;

    @Column({ type: DataType.STRING })
    declare landline_number: string;

    @Column({ type: DataType.STRING })
    declare image: string;

    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare email: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
    declare is_active: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false, defaultValue: false })
    declare is_external: boolean;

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

    @BelongsTo(() => Partner)
    declare partner: Partner;

    @BelongsToMany(() => Group, {
        through: () => UserGroup,
        constraints: false
    })
    declare groups: Group[];

    @BelongsToMany(() => Role, {
        through: () => UserRole,
        constraints: false
    })
    declare roles: Role[];
}
