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
import User from "./User";
import { v4 as uuidv4 } from "uuid";
import { Location } from "./Location";

/**
 * Model representing a Review.
 * Each review is associated with a Customer and Location and has a unique ID, comment, platform, timestamps, etc.
 */
@Table({ tableName: "reviews", timestamps: false })
export class Review extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        review_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        user_id!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        location_id!: string;

    @Column({ type: DataType.TEXT("long"), allowNull: false })
        text!: string;

    @Index("review_hash_index")
    @Column({ type: DataType.STRING, allowNull: false })
        review_hash!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        author_name!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        author_url!: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
        is_paid!: boolean;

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

    @BelongsTo(() => User)
        user!: User;

    @BelongsTo(() => Location)
        location!: Location;
}
