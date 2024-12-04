import Location from "@config/db/models/Location";
import {
    IChartData
} from "@modules/company-management-service/services/io/IMetrics";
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

@Table({ tableName: "location_metrics", timestamps: false })
export default class LocationMetrics extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare location_metrics_id: string;

    @ForeignKey(() => Location)
    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare location_id: string;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_reviews: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_good: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_bad: number;

    @Column({ type: DataType.FLOAT, allowNull: false, defaultValue: 0 })
    declare rating: number;

    @Column({ type: DataType.NUMBER, allowNull: false, defaultValue: 0 })
    declare total_trees: number;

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

    @BelongsTo(() => Location)
    location: Location;
}
