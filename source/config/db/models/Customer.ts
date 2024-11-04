import {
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
import { DataTypes } from "sequelize";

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
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        stripe_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        first_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        last_name!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        gender!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        mobile_number!: string;

    @Index("customer_email_index")
    @Column({ type: DataType.STRING, allowNull: false })
        email!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        password!: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
        must_change_password!: boolean;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
        is_active!: boolean;

    @Column({ type: DataType.STRING, allowNull: true })
        profile_picture!: string;

    @Column({ type: DataType.NUMBER, allowNull: true })
        landline_number!: number;

    @Column({ type: DataType.STRING, allowNull: false })
        source_of_client!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        responsible_sales_agent!: string;

    @Column({ type: DataTypes.ARRAY(DataTypes.STRING), allowNull: true })
        business_goals!: string[];

    @Column({ type: DataType.STRING, allowNull: true })
        lead_id!: string;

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

    @HasMany(() => Company)
        companies!: Company[];

    @HasMany(() => Group, {
        constraints: false,
        foreignKey: "customer_id",
        foreignKeyConstraint: false
    })
        groups!: Group[];

    @HasMany(() => Role, {
        constraints: false,
        foreignKey: "customer_id",
        foreignKeyConstraint: false
    })
        roles!: Role[];
}
