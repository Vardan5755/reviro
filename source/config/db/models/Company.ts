import {
    BelongsTo,
    Column,
    DataType,
    Default,
    ForeignKey,
    HasMany,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import Customer from "./Customer";
import { v4 as uuidv4 } from "uuid";
import { Location } from "./Location";
import { Billing } from "./Billing";

/**
 * Model representing a Company.
 * Each company is associated with a Customer and has a unique ID, name, and timestamps.
 */
@Table({ tableName: "companies", timestamps: false })
export class Company extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        company_id!: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
        customer_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        payment_method_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        website!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        nature_of_business!: string;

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

    @BelongsTo(() => Customer)
        customer!: Customer;

    @HasMany(() => Location)
        locations!: Location[];

    @HasMany(() => Billing)
        billings!: Billing[];
}
