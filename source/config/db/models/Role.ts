import Customer from "@config/db/models/Customer";
import CustomerRole from "@config/db/models/CustomerRole";
import Partner from "@config/db/models/Partner";
import Reviewer from "@config/db/models/Reviewer";
import ReviewerRole from "@config/db/models/ReviewerRole";
import RolePermission from "@config/db/models/RolePermission";
import User from "@config/db/models/User";
import UserRole from "@config/db/models/UserRole";
import { IRole } from "@modules/auth-service/authorization/authorize/io/IRole";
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
import Permission from "./Permission";

interface RoleCreationAttributes extends Omit<IRole, "role_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Role.
 * Each role is associated with a Group, User and Permission and has a unique ID, name, description and timestamps.
 */
@Table({ tableName: "roles", timestamps: false })
export default class Role extends Model<IRole, RoleCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare role_id: string;

    @ForeignKey(() => Partner)
    @Index
    @Column({ type: DataType.STRING })
    declare partner_id: string;

    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare name: string;

    @Column({ type: DataType.STRING })
    declare description: string;

    @Column({ type: DataType.STRING, unique:true })
    declare label: string;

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

    @BelongsToMany(() => Permission, {
        through: () => RolePermission,
        constraints: false
    })
    declare permissions: Permission[];

    @BelongsToMany(() => Customer, {
        through: () => CustomerRole,
        constraints: false
    })
    declare customer: Customer;

    @BelongsToMany(() => User, {
        through: () => UserRole,
        constraints: false
    })
    declare user: User;

    @BelongsToMany(() => Reviewer, {
        through: () => ReviewerRole,
        constraints: false
    })
    declare reviewer: Reviewer;

    @BelongsTo(() => Partner)
    declare partner: Partner;
}
