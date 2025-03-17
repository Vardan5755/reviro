import Customer from "@config/db/models/Customer";
import CustomerGroup from "@config/db/models/CustomerGroup";
import GroupPermission from "@config/db/models/GroupPermission";
import GroupRole from "@config/db/models/GroupRole";
import Partner from "@config/db/models/Partner";
import Reviewer from "@config/db/models/Reviewer";
import ReviewerGroup from "@config/db/models/ReviewerGroup";
import User from "@config/db/models/User";
import UserGroup from "@config/db/models/UserGroup";
import {
    IGroup
} from "@modules/auth-service/authorization/authorize/io/IGroup";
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
import Role from "./Role";

interface GroupCreationAttributes extends Omit<IGroup, "group_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Group.
 * Each group can have multiple roles and permissions.
 */
@Table({ tableName: "groups", timestamps: false })
export default class Group extends Model<IGroup, GroupCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare group_id: string;

    @ForeignKey(() => Partner)
    @Index
    @Column({ type: DataType.STRING })
    declare partner_id: string;

    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare name: string;

    @Column({ type: DataType.STRING })
    declare description: string;

    @Column({ type: DataType.STRING, unique: true })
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

    @BelongsToMany(() => Role, {
        through: () => GroupRole,
        constraints: false
    })
    declare roles: Role[];

    @BelongsToMany(() => Permission, {
        through: () => GroupPermission,
        constraints: false
    })
    declare permissions: Permission[];

    @BelongsToMany(() => Customer, {
        through: () => CustomerGroup,
        constraints: false
    })
    declare customer: Customer;

    @BelongsToMany(() => User, {
        through: () => UserGroup,
        constraints: false
    })
    declare user: User;

    @BelongsToMany(() => Reviewer, {
        through: () => ReviewerGroup,
        constraints: false
    })
    declare reviewer: Reviewer;

    @BelongsTo(() => Partner)
    declare partner: Partner;
}
