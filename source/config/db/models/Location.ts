import {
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
import Review from "./Review";
import Subscription from "./Subscription";
import Ngo from "./Ngo";
import Billing from "./Billing";
import Shipping from "./Shipping";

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
        location_id!: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false })
        company_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        place_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        address!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        slug!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        link!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        place!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        stripe_subscription_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        image_url!: string;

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

    @HasMany(() => Review, {
        constraints: false,
        foreignKey: "location_id",
        foreignKeyConstraint: false
    })
        reviews!: Review[];

    @HasMany(() => Ngo, {
        constraints: false,
        foreignKey: "location_id",
        foreignKeyConstraint: false
    })
        ngos!: Ngo[];

    @HasOne(() => Subscription)
        subscription!: Subscription;

    @HasOne(() => Billing)
        billing!: Billing;

    @HasOne(() => Shipping)
        shipping!: Shipping;
}
