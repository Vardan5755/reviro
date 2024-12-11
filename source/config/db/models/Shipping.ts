import { IShipping } from "@modules/payment-service/services/io/IShipping";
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

interface ShippingCreationAttributes extends Omit<IShipping, "shipping_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Shipping.
 */
@Table({ tableName: "shippings", timestamps: false })
export default class Shipping extends Model<IShipping, ShippingCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare shipping_id: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare street: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare city: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare country: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare postcode: string;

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
