import { IReviewTask } from "@modules/review-service/services/io/IReview";
import {
    Column,
    DataType,
    Default,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface ReviewCreationAttributes extends Omit<IReviewTask, "review_task_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Review Tasks.
 */
@Table({ tableName: "review_tasks", timestamps: false })
export default class ReviewTask extends Model<IReviewTask, ReviewCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare review_task_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare status: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare external_task_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare results_location: string;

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
}
