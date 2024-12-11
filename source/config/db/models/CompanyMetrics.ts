import Company from "@config/db/models/Company";
import {
    IChartData,
    ICompanyMetrics
} from "@modules/company-service/services/io/IMetrics";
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

interface CompanyMetricsCreationAttributes extends Omit<ICompanyMetrics, "company_metrics_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a CompanyMetrics.
 */
@Table({ tableName: "company_metrics", timestamps: false })
export default class CompanyMetrics extends Model<ICompanyMetrics, CompanyMetricsCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare company_metrics_id: string;

    @ForeignKey(() => Company)
    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare company_id: string;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_reviews: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_good: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_bad: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_subscription_amount: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_trees: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare rating: number;

    @Column({ type: DataType.JSONB, allowNull: false, defaultValue: [] })
    declare chart_data: IChartData[];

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

    @BelongsTo(() => Company)
    declare company: Company;
}
