import ReviewerGroup from "@config/db/models/ReviewerGroup";
import ReviewerRole from "@config/db/models/ReviewerRole";
import { IReviewer } from "@modules/user-service/services/io/IReviewer";
import {
    BelongsToMany,
    Column,
    DataType,
    Default,
    HasMany,
    Index,
    Model,
    PrimaryKey,
    Table
} from "sequelize-typescript";
import { v4 as uuidv4 } from "uuid";
import Group from "./Group";
import Review from "./Review";
import Role from "./Role";

interface ReviewerCreationAttributes extends Omit<IReviewer, "reviewer_id" | "created_at" | "updated_at">
{
}

/**
 * Model representing a Reviewer.
 * Each reviewer has a unique ID, first name, last name, email, location, and timestamps.
 */
@Table({ tableName: "reviewers", timestamps: false })
export default class Reviewer extends Model<IReviewer, ReviewerCreationAttributes>
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
    declare reviewer_id: string;

    @Index("reviewer_google_id_index")
    @Column({ type: DataType.STRING, unique: true, allowNull: true })
    declare google_id: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare location_id: string;

    @Column({ type: DataType.BOOLEAN, allowNull: true })
    declare must_change_password: boolean;

    @Column({ type: DataType.STRING, allowNull: false })
    declare first_name: string;

    @Column({ type: DataType.STRING, allowNull: false })
    declare last_name: string;

    @Column({ type: DataType.STRING, allowNull: false, unique: true })
    declare email: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare image: string;

    @Column({ type: DataType.STRING, allowNull: true })
    declare profile_picture: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare created_at: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
    declare updated_at: number;

    @HasMany(() => Review, { foreignKey: "reviewer_id", constraints: false })
    declare reviews: Review[];

    @BelongsToMany(() => Group, {
        through: () => ReviewerGroup,
        constraints: false
    })
    declare groups: Group[];

    @BelongsToMany(() => Role, {
        through: () => ReviewerRole,
        constraints: false
    })
    declare roles: Role[];
}
