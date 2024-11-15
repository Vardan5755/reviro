import Billing from "@config/db/models/Billing";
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
import Customer from "./Customer";
import Location from "./Location";

/**
 * Model representing a Company.
 * Each company is associated with a Customer and has a unique ID, name, and timestamps.
 */
@Table({ tableName: "companies", timestamps: false })
export default class Company extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    company_id!: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    stripe_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    payment_method_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
    name!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    website!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    nature_of_business!: string;

    @Column({ type: DataType.STRING, allowNull: true })
    size!: string;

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

    @HasMany(() => Location)
    locations!: Location[];

    @HasOne(() => Billing)
    billing!: Billing;

    @BelongsTo(() => Customer)
    customer!: Customer;
}
