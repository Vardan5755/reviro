import { GeneratedTemplate } from "@config/db/models/GeneratedTemplate";
import LocationMetrics from "@config/db/models/LocationMetrics";
import { ILocation } from "@modules/location-service/services/io/ILocation";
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

interface LocationCreationAttributes extends Omit<ILocation, "location_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Location.
 * Each location is associated with a Company and has a unique ID, address, and timestamps.
 */
@Table({ tableName: "locations", timestamps: false })
export default class Location extends Model<ILocation, LocationCreationAttributes>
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
    declare name: string;

    @Column({ type: DataType.STRING, unique: true, allowNull: true })
    declare place_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare address: string;

    @Column({ type: DataType.STRING, unique: true, allowNull: false })
    declare slug: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare heroboard_name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare link: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare stripe_subscription_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare image: string;

    @Column({ type: DataType.BOOLEAN, defaultValue: true, allowNull: true })
    declare is_heroboard_active: boolean;

    @Column({ type: DataType.BOOLEAN, defaultValue: true, allowNull: false })
    declare is_initial_fetch: boolean;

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
    declare reviews: Review[];

    @HasMany(() => Ngo, { foreignKey: "location_id", constraints: false })
    declare ngos: Ngo[];

    @HasOne(() => Subscription, {
        foreignKey: "location_id",
        as: "subscription"
    })
    declare subscription: Subscription;

    @HasOne(() => Shipping, {
        foreignKey: "location_id",
        as: "shipping"
    })
    declare shipping: Shipping;

    @HasOne(() => LocationMetrics)
    declare location_metrics: LocationMetrics;

    @HasMany(() => GeneratedTemplate)
    declare generatedTemplates: GeneratedTemplate[];

    @BelongsTo(() => Company)
    declare company: Company;
}
