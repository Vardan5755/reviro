import Billing from "@config/db/models/Billing";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import Review from "@config/db/models/Review";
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
    declare company_id: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare stripe_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare payment_method_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare website: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare nature_of_business: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare size: string;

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

    @HasMany(() => Review, { foreignKey: "company_id", constraints: false })
    reviews: Review[];

    @HasMany(() => Location)
    locations: Location[];

    @HasOne(() => Billing)
    billing: Billing;

    @HasOne(() => CompanyMetrics)
    company_metrics: CompanyMetrics;

    @BelongsTo(() => Customer)
    customer: Customer;
}
