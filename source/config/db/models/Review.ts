import Company from "@config/db/models/Company";
import Location from "@config/db/models/Location";
import Reviewer from "@config/db/models/Reviewer";
import { IReview } from "@modules/review-service/services/io/IReview";
import {
    BelongsTo,
    Column,
    DataType,
    Default,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";

interface ReviewCreationAttributes extends Omit<IReview, "review_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Review.
 * Each review is associated with a Customer and Location and has a unique ID, comment, platform, timestamps, etc.
 */
@Table({ tableName: "reviews", timestamps: false })
export default class Review extends Model<IReview, ReviewCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare review_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare reviewer_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare location_id: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare company_id: string;

    @Column({ type: DataType.TEXT("long"), allowNull: true })
    declare text: string;

    @Index("review_hash_index")
    @Column({ type: DataType.STRING, allowNull: false })
    declare review_hash: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare first_name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare last_name: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare author_url: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare sentiment: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
    declare payable: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare source: string;

    @Column({ type: DataType.NUMBER, allowNull: false })
    declare time: number;

    @Column({ type: DataType.FLOAT, allowNull: false })
    declare rating: number;

    @Column({ type: DataType.STRING, allowNull: true })
    declare certificate: string;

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

    @BelongsTo(() => Reviewer, {
        foreignKey: "reviewer_id",
        constraints: false
    })
    declare reviewer: Reviewer;

    @BelongsTo(() => Location, {
        foreignKey: "location_id",
        constraints: false
    })
    declare location: Location;

    @BelongsTo(() => Company, {
        foreignKey: "company_id",
        constraints: false
    })
    declare company: Company;
}
