import {
    ISubscription
} from "@modules/payment-service/services/io/ISubscription";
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

interface SubscriptionCreationAttributes extends Omit<ISubscription, "subscription_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Subscription.
 * Each Subscription is associated with a Company and has a unique ID, address, and timestamps.
 */
@Table({ tableName: "subscriptions", timestamps: false })
export default class Subscription extends Model<ISubscription, SubscriptionCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare subscription_id: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({ type: DataType.NUMBER, allowNull: true })
    declare trial_duration: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare duration: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare start_date: number;

    @Column({ type: DataType.FLOAT, allowNull: false })
    declare licence_fee: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare price_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare currency: number;

    @Column({ type: DataType.STRING, allowNull: false })
    declare social_contribution_fee: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare licence_billing_cycle: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: () => Date.now()
    })
    declare updated_at: number;

    @BelongsTo(() => Location)
    declare location: Location;
}
