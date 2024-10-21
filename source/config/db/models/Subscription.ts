import { BelongsTo, Column, DataType, Default, ForeignKey, Model, PrimaryKey, Table } from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Customer from "./Customer";
import { Company } from "./Company";
import { Location } from "./Location";

/**
 * Model representing a Subscription.
 * Each Subscription is associated with a Company and has a unique ID, address, and timestamps.
 */
@Table({ tableName: "subscriptions", timestamps: false })
export class Subscription extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        subscription_id!: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
        customer_id!: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
        company_id!: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false })
        location_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        subscription_duration!: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
        subscription_start_date!: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
        subscription_billing_start_date!: number;

    @Column({ type: DataType.STRING, allowNull: false })
        licence_fee!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        social_contribution_fee!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        licence_billing_cycle!: string;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: () => Date.now() })
        created_at!: number;

    @Column({ type: DataType.BIGINT, allowNull: false, defaultValue: () => Date.now() })
        updated_at!: number;

    @BelongsTo(() => Customer)
        customer!: Customer;

    @BelongsTo(() => Company)
        company!: Company;

    @BelongsTo(() => Location)
        location!: Location;
}
