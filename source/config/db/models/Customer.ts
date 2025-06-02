import CustomerGroup from "@config/db/models/CustomerGroup";
import CustomerOrder from "@config/db/models/CustomerOrder";
import CustomerRole from "@config/db/models/CustomerRole";
import { ICustomer } from "@modules/user-service/services/io/ICustomer";
import { BelongsToMany, Column, DataType, Default, HasMany, Index, Model, PrimaryKey, Table } from "sequelize-typescript";
import Company from "./Company";
import Group from "./Group";
import Role from "./Role";
import { v4 as uuidv4 } from "uuid";

interface CustomerCreationAttributes extends Omit<ICustomer, "customer_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Customer.
 * Each customer has a unique ID, first name, last name, email, password, role, status, and timestamps.
 */
@Table({ tableName: "customers", timestamps: false })
export default class Customer extends Model<ICustomer, CustomerCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_short_id: string;

    @Index
    @Column({ type: DataType.STRING, unique: true })
    declare google_id: string;

    @Column({ type: DataType.STRING })
    declare first_name: string;

    @Column({ type: DataType.STRING })
    declare last_name: string;

    @Column({ type: DataType.STRING })
    declare image: string;

    @Column({ type: DataType.STRING })
    declare phone_number: string;

    @Column({ type: DataType.BIGINT })
    declare customer_call_date: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare onboarding_status: string;

    @Column({ type: DataType.STRING })
    declare gender: string;

    @Column({ type: DataType.STRING })
    declare title: string;

    @Index
    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare email: string;

    @Column({ type: DataType.STRING })
    declare password: string;

    @Column({ type: DataType.BOOLEAN })
    declare must_change_password: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
    declare is_self_onboarded: boolean;

    @Column({ type: DataType.STRING })
    declare profile_picture: string;

    @Column({ type: DataType.STRING })
    declare landline_number: string;

    @Column({ type: DataType.STRING })
    declare source_of_client: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare stripe_account: string;

    @Column({ type: DataType.STRING })
    declare responsible_sales_agent: string;

    @Column({ type: DataType.ARRAY(DataType.STRING) })
    declare business_goals: string[];

    @Column({ type: DataType.STRING })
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
    declare companies: Company[];

    @HasMany(() => CustomerOrder)
    declare customer_orders: CustomerOrder[];

    @BelongsToMany(() => Group, {
        through: () => CustomerGroup,
        constraints: false
    })
    declare groups: Group[];

    @BelongsToMany(() => Role, {
        through: () => CustomerRole,
        constraints: false
    })
    declare roles: Role[];
}
