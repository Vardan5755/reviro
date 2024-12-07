import LocationMetrics from "@config/db/models/LocationMetrics";
import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    HasMany,
    HasOne,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Company from "./Company";
import Ngo from "./Ngo";
import Review from "./Review";
import Shipping from "./Shipping";
import Subscription from "./Subscription";

/**
 * Model representing a Location.
 * Each location is associated with a Company and has a unique ID, address, and timestamps.
 */
@Table({ tableName: "locations", timestamps: false })
export default class Location extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare place_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare address: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare slug: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare link: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare stripe_subscription_id: string;

    @Column({ type: DataType.BLOB("long"), allowNull: true })
    declare image: string;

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

    @HasMany(() => Review, { foreignKey: "location_id", constraints: false })
    reviews: Review[];

    @HasMany(() => Ngo, { foreignKey: "location_id", constraints: false })
    ngos: Ngo[];

    @HasOne(() => Subscription, {
        foreignKey: "location_id",
        as: "subscription"
    })
    subscription: Subscription;

    @HasOne(() => Shipping, {
        foreignKey: "location_id",
        as: "shipping"
    })
    shipping: Shipping;

    @HasOne(() => LocationMetrics)
    location_metrics: LocationMetrics;

    @BelongsTo(() => Company)
    company: Company;
}
