import CustomerGroup from "@config/db/models/CustomerGroup";
import CustomerRole from "@config/db/models/CustomerRole";
import { DataTypes } from "sequelize";
import {
    BelongsToMany,
    Column,
    DataType,
    Default,
    HasMany,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Company from "./Company";
import Group from "./Group";
import Role from "./Role";

/**
 * Model representing a Customer.
 * Each customer has a unique ID, first name, last name, email, password, role, status, and timestamps.
 */
@Table({ tableName: "customers", timestamps: false })
export default class Customer extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Index("customer_google_id_index")
    @Column({ type: DataType.STRING, allowNull: true })
    declare google_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare first_name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare last_name: string;

    @Column({ type: DataType.BLOB("long"), allowNull: true })
    declare image: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare phone_number: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare onboarding_status: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare gender: string;

    @Index("customer_email_index")
    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare email: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare password: string;

    @Column({ type: DataType.BOOLEAN, allowNull: true })
    declare must_change_password: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
    declare is_active: boolean;

    @Column({ type: DataType.STRING, allowNull: true })
    declare profile_picture: string;

    @Column({ type: DataType.NUMBER, allowNull: true })
    declare landline_number: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare source_of_client: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare responsible_sales_agent: string;

    @Column({ type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true })
    declare business_goals: string[];

    @Column({ type: DataType.STRING, allowNull: true })
    declare lead_id: string;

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

    @HasMany(() => Company)
    companies: Company[];

    @BelongsToMany(() => Group, {
        through: () => CustomerGroup,
        constraints: false
    })
    groups: Group[];

    @BelongsToMany(() => Role, {
        through: () => CustomerRole,
        constraints: false
    })
    roles: Role[];
}
