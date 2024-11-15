import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Location from "./Location";

/**
 * Model representing a Subscription.
 * Each Subscription is associated with a Company and has a unique ID, address, and timestamps.
 */
@Table({ tableName: "subscriptions", timestamps: false })
export default class Subscription extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    subscription_id!: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false })
    location_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    company_id!: string;

    @Column({ type: DataType.NUMBER, allowNull: true })
    trial_duration!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    duration!: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    start_date!: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
    billing_start_date!: number;

    @Column({ type: DataType.NUMBER, allowNull: false })
    licence_fee!: number;

    @Column({ type: DataType.STRING, allowNull: false })
    social_contribution_fee!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    licence_billing_cycle!: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    created_at!: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    updated_at!: number;

    @BelongsTo(() => Location)
    location!: Location;
}
