import { Column, DataType, Default, HasMany, HasOne, Index, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import { Company } from "./Company";
import { BillingInfo } from "./BillingInfo";
import { Subscription } from "./Subscription";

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

    @Index("customer_google_id_index")
    @Column({ type: DataType.STRING, allowNull: true })
        google_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        first_name!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        gender!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        last_name!: string;

    @Index("customer_email_index")
    @Column({ type: DataType.STRING, allowNull: false })
        email!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        password!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        status!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        profile_picture!: string;

    @Column({ type: DataType.NUMBER, allowNull: true })
        landing_number!: number;

    @Column({ type: DataType.STRING, allowNull: true })
        source_of_client!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        responsible_sales_agent!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        business_goals!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        lead_id!: string;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: (): number => Date.now() })
        created_at!: number;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: (): number => Date.now() })
        updated_at!: number;

    @HasMany(() => Company)
        companies!: Company[];

    @HasMany(() => BillingInfo)
        billing_infos!: BillingInfo[];

    @HasOne(() => Subscription)
        subscription!: Subscription;
}
