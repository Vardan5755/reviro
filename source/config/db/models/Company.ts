import Billing from "@config/db/models/Billing";
import CompanyMetrics from "@config/db/models/CompanyMetrics";
import Review from "@config/db/models/Review";
import Subscription from "@config/db/models/Subscription";
import { ICompany } from "@modules/company-service/services/io/ICompany";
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

interface CompanyCreationAttributes extends Omit<ICompany, "company_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Company.
 * Each company is associated with a Customer and has a unique ID, name, and timestamps.
 */
@Table({ tableName: "companies", timestamps: false })
export default class Company extends Model<ICompany, CompanyCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @ForeignKey(() => Customer)
    @Column({ type: DataType.STRING, allowNull: false })
    declare customer_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare stripe_customer_id: string;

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

    @Column({ type: DataType.STRING, allowNull: false })
    declare stripe_account: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare stripe_subscription_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare payment_method_last_4: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare payment_method_type: string;

    @Column({ type: DataType.STRING, allowNull: true })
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
    declare reviews: Review[];

    @HasMany(() => Location)
    declare locations: Location[];

    @HasOne(() => Billing)
    declare billing: Billing;

    @HasOne(() => Subscription, {
        foreignKey: "company_id",
        as: "subscription"
    })
    declare subscription: Subscription;

    @HasOne(() => CompanyMetrics)
    declare company_metrics: CompanyMetrics;

    @BelongsTo(() => Customer)
    declare customer: Customer;
}
