import {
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

/**
 * Model representing a Reviewer.
 * Each reviewer has a unique ID, first name, last name, email, location, and timestamps.
 */
@Table({ tableName: "reviewers", timestamps: false })
export default class Reviewer extends Model
{
    @PrimaryKey
    @Default(uuidv4)
    @Column({ type: DataType.STRING, allowNull: false })
        reviewer_id!: string;

    @Index("reviewer_google_id_index")
    @Column({ type: DataType.STRING, allowNull: false })
        google_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        location_id!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        password!: string;

    @Column({ type: DataType.BOOLEAN, allowNull: false })
        must_change_password!: boolean;

    @Column({ type: DataType.STRING, allowNull: false })
        first_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        last_name!: string;

    @Column({ type: DataType.STRING, allowNull: false })
        email!: string;

    @Column({ type: DataType.STRING, allowNull: true })
        profile_picture!: string;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
        created_at!: number;

    @Column({
        type: DataType.BIGINT,
        allowNull: false,
        defaultValue: (): number => Date.now()
    })
        updated_at!: number;

    @HasMany(() => Review, {
        constraints: false,
        foreignKey: "reviewer_id",
        foreignKeyConstraint: false
    })
        reviews!: Review[];

    @HasMany(() => Group, {
        constraints: false,
        foreignKey: "reviewer_id",
        foreignKeyConstraint: false
    })
        groups!: Group[];

    @HasMany(() => Role, {
        constraints: false,
        foreignKey: "reviewer_id",
        foreignKeyConstraint: false
    })
        roles!: Role[];
}
